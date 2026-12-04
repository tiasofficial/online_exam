var answersheetModel = require('../models/answersheet');
const questionModel = require('../models/question');
var testModel = require('../models/test');
const testRegistrationModel = require('../models/testRegistration');
const { scoreAnswer } = require('./examScoring');

var getTestStatus = (test) => {
  if(test.status === 'CANCELLED')
    return test.status;
  var status = 'CREATED'
  var now = new Date();
  if(Date.parse(test.resultTime) < now) {
    status = 'RESULT_DECLARED';
  } else if(Date.parse(test.endTime) < now) {
    status = 'TEST_COMPLETE';
  } else if(Date.parse(test.startTime) < now) {
    status = 'TEST_STARTED';
  } else if(Date.parse(test.regEndTime) < now) {
    status = 'REGISTRATION_COMPLETE'
  } else if(Date.parse(test.regStartTime) < now) {
    status = 'REGISTRATION_STARTED';
  }
  return status;
}

var getAttemptEndTime = (test, startAttemptTime, reassignEndTime) => {
  var regularEndTime = new Date(Date.parse(startAttemptTime) + (test.duration*1000));
  var endTime = new Date(Date.parse(reassignEndTime || test.endTime));
  return regularEndTime < endTime ? regularEndTime : endTime; 
}

var sortByIds = (questions, questionids) => {
  const questionsById = new Map(questions.map(question => [question._id.toString(), question]));
  return questionids.map(questionId => questionsById.get(questionId.toString())).filter(Boolean);
}

var getIndex = (questionDetail,questionids) => {
  for(var j in questionids) {
    if(questionDetail._id.toString() === questionids[j].toString()) 
      return j;
  }
  return -1;
}

var calculateMarks = async(questionids, answers, ansid, examFormat) => {
  var marks = 0;
  var questionDetails = await questionModel.find({_id:{$in:questionids}})
  .catch(err => {
    console.log(err);
  })
  if(questionDetails.length !== questionids.length) {
    console.log("not all questions found");
    return;
  }
  for(var i in questionDetails) {
    var index = getIndex(questionDetails[i],questionids);
    if(index !== -1) {
      marks += scoreAnswer(questionDetails[i], answers[index], Number(index), examFormat).marks;
    }
  }

  answersheetModel.findOneAndUpdate({_id:ansid, completed:true},{score:marks})
  .then(result=>{
    console.log("score is added in answersheet "+ansid);
  })
  .catch(err=> {
    console.log(err);
  })
  
}

var startTestForStudent = async(req,res,next)=> {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    return res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  }

  req.check('testid','empty test id').notEmpty();

  var errors = req.validationErrors()
  if(errors) {
    return res.status(400).json({
      success : false,
      message : 'Invalid inputs',
      errors : errors
    })
  }

  try {
    const test = await testModel.findById(req.body.testid).populate({
      path: 'targetClass',
      select: 'name examType students'
    });
    if (!test) {
      return res.json({ success: false, message: "Unable to find test" });
    }

    const correctStatus = getTestStatus(test);
    if (correctStatus !== test.status) {
      testModel.updateOne({ _id: test._id }, { $set: { status: correctStatus } })
        .catch(err => console.log('Unable to refresh test status:', err));
    }
    test.status = correctStatus;
    const [userReg, hasAnyAssignments] = await Promise.all([
      testRegistrationModel.findOne({ user: creator._id, test: test._id }),
      testRegistrationModel.exists({ test: test._id })
    ]);
    const reassignEndTime = userReg && userReg.reassignEndTime && Date.parse(userReg.reassignEndTime) > Date.now()
      ? userReg.reassignEndTime
      : null;

    if (test.status !== 'TEST_STARTED' && !reassignEndTime) {
      return res.json({
        success: false,
        message: test.status === 'TEST_COMPLETE' ? "Test time is over" : "Test is not started"
      });
    }

    if (hasAnyAssignments && !userReg) {
      return res.json({ success: false, message: "You are not assigned to this test" });
    }

    if (!hasAnyAssignments && test.targetClass) {
      const enrolledStudents = test.targetClass.students || [];
      const isEnrolledInClass = enrolledStudents.some(studentId => studentId.toString() === creator._id.toString());
      if (!isEnrolledInClass) {
        return res.json({ success: false, message: "You are not enrolled in the class for this test" });
      }
      if (test.regStartTime && !userReg) {
        return res.json({ success: false, message: "You are not registered for this test" });
      }
    } else if (!hasAnyAssignments && test.regStartTime && !userReg) {
      return res.json({ success: false, message: "You are not registered for this test" });
    }

    let answersheet = await answersheetModel.findOne({ student: creator._id, test: test._id });
    const isNewAttempt = !answersheet;
    if (answersheet && Date.now() > getAttemptEndTime(test, answersheet.startTime, reassignEndTime)) {
      await answersheetModel.findByIdAndUpdate(answersheet._id, { completed: true });
      answersheet.completed = true;
      calculateMarks(test.questions, answersheet.answers, answersheet._id, test.examFormat || test.targetClass?.examType);
    }
    if (answersheet && answersheet.completed) {
      return res.json({ success: false, message: 'you have taken this test' });
    }
    if (!answersheet) {
      answersheet = await new answersheetModel({ test: test._id, student: creator._id }).save();
    }

    // Fetch only fields used during the test and do it in the same request that
    // starts/resumes the attempt, instead of making the browser wait for a
    // second round trip after this endpoint returns.
    const questionDocs = await questionModel.find({ _id: { $in: test.questions } })
      .select('body bodyImage options optionImages questionType marks subject')
      .lean();
    const questions = sortByIds(questionDocs, test.questions);
    if (!questions.length || questions.length !== test.questions.length) {
      return res.status(500).json({ success: false, message: 'Unable to load all questions for this test' });
    }

    const startTime = answersheet.startTime || new Date();
    if (!answersheet.startTime) {
      await answersheetModel.findByIdAndUpdate(answersheet._id, { startTime });
      answersheet.startTime = startTime;
    }

    const testForAttempt = {
      _id: test._id,
      title: test.title,
      duration: test.duration,
      examFormat: test.examFormat,
      questionCount: questions.length,
      targetClass: test.targetClass ? {
        _id: test.targetClass._id,
        name: test.targetClass.name,
        examType: test.targetClass.examType
      } : null
    };

    return res.json({
      success: true,
      message: isNewAttempt ? 'Test started' : 'test is already started',
      answersheet,
      questions,
      test: testForAttempt
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ success: false, message: "Unable to start test" });
  }
}

var getQuestionsAndSetStartTime = async(req,res,next)=> {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  } 

  req.check('addStartTime','boolean to add start time not found').isBoolean();
  req.check('answersheetid','answersheet id not found').notEmpty();
  req.check('questionid','Invalid length of list of question').isArray({min:1});
  req.check('questionid.*','Invalid question id').notEmpty();
  
  var errors = req.validationErrors()
  if(errors) {
    console.log(errors);
    res.json({
      success:false,
      message: 'Invalid inputs',
      errors : errors
    })
    return;
  }

  var ques = await questionModel.find({_id:{$in:req.body.questionid}});
  var questions = sortByIds(ques,req.body.questionid);

  var startTime = "";
  if(req.body.addStartTime) {
    startTime = new Date();
    var answersheet = await answersheetModel.findByIdAndUpdate(req.body.answersheetid,{startTime:startTime })
    .catch((err=> {
      res.json({
        success : false,
        message : "Internal server error"
      })
      return;
    }))
  } else {
    var answersheet = await answersheetModel.findById({_id:req.body.answersheetid})
    .catch((err=> {
      res.json({
        success : false,
        message : "Internal server error"
      })
      return;
    }))
    if(answersheet) {
      startTime = answersheet.startTime;
    }
  }
  console.log(startTime);
  if(startTime>0) {
    res.json({
      success : true,
      startTime : startTime,
      questions : questions.map(x=>({ 
        _id:x._id,
        body:x.body,
        bodyImage: x.bodyImage,
        options:x.options,
        optionImages: x.optionImages,
        questionType: x.questionType,
        marks : x.marks,
        subject: x.subject
      }))
    })
  } else {
    res.json({
      success : false,
      message : "answersheet not found"
    })
  }

}

const sanitizeTrackingNumArray = (arr) => {
  if (!Array.isArray(arr)) return [];
  return arr.map(v => (typeof v === 'number' && !isNaN(v)) ? Math.max(0, Math.round(v)) : 0);
};

var saveAnswer = async(req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  }

  req.check('answersheetid','answersheet id not found').notEmpty();
  req.check('answers','Invalid length of list of answers').isArray({min:1});

  var errors = req.validationErrors()
  if(errors) {
    console.log(errors);
    res.json({
      success:false,
      message: 'Invalid inputs',
      errors : errors
    })
    return;
  }

  var answersheet = await answersheetModel.findById({_id:req.body.answersheetid})
  .catch((err=> {
    res.json({
      success : false,
      message : "Internal server error"
    })
    return;
  }))
  if(answersheet) {
    if(answersheet.completed) {
      res.json({
        success : true,
        testDone : true,
        message : "Test is completed"
      })
      return;
    }
    var test = await testModel.findById({_id:answersheet.test})
    .catch((err)=>{
      console.log(err);
      console.log("could not mark answersheet completed");
    })

    // Look up reassignEndTime for this student
    let reassignEndTime = null;
    try {
      const reg = await testRegistrationModel.findOne({ user: creator._id, test: answersheet.test });
      if (reg && reg.reassignEndTime && Date.parse(reg.reassignEndTime) > Date.now()) {
        reassignEndTime = reg.reassignEndTime;
      }
    } catch(e) { console.log(e); }
    
    if(Date.now() - getAttemptEndTime(test, answersheet.startTime, reassignEndTime) > 0) {
      let updateData = { answers: req.body.answers, completed : true };
      if (req.body.timeSpent) updateData.timeSpent = sanitizeTrackingNumArray(req.body.timeSpent);
      if (req.body.revisitCounts) updateData.revisitCounts = sanitizeTrackingNumArray(req.body.revisitCounts);
      answersheetModel.findByIdAndUpdate(req.body.answersheetid, updateData)
      .then(()=>{
        res.json({
          success : true,
          testDone : true,
          message : "answers updated"
        })
        calculateMarks(test.questions, req.body.answers, req.body.answersheetid, test.examFormat || test.targetClass?.examType);
      }).catch((err)=>{
        console.log(err);
        console.log("could not update answers and complete test");
      })
    }
    else {
      let updateData = { answers: req.body.answers };
      if (req.body.timeSpent) updateData.timeSpent = sanitizeTrackingNumArray(req.body.timeSpent);
      if (req.body.revisitCounts) updateData.revisitCounts = sanitizeTrackingNumArray(req.body.revisitCounts);
      answersheetModel.findByIdAndUpdate(req.body.answersheetid, updateData)
      .then(()=>{
        res.json({
          success : true,
          testDone : false,
          message : "answers updated"
        })
      }).catch((err)=>{
        console.log(err);
        console.log("could not update answers");
      })
    }
  } else {
    res.json({
      success : false,
      message : "Answersheet not found"
    })
  }
}

const saveAnswerandEndTest = async(req,res,next)=> {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  }

  req.check('answersheetid','answersheet id not found').notEmpty();
  req.check('answers','Invalid length of list of answers').isArray({min:1});

  var answersheet = await answersheetModel.findById({_id:req.body.answersheetid})
  .catch((err=> {
    res.json({
      success : false,
      message : "Internal server error"
    })
    return;
  }))

  if(answersheet) {
    if(answersheet.completed) {
      res.json({
        success : true,
        message : "Test is completed"
      })
      return;
    }
    var test = await testModel.findById({_id:answersheet.test})
    .catch((err)=>{
      console.log(err);
      console.log("could not mark answersheet completed");
    })

    // Look up reassignEndTime for this student
    let reassignEndTime = null;
    try {
      const reg = await testRegistrationModel.findOne({ user: creator._id, test: answersheet.test });
      if (reg && reg.reassignEndTime && Date.parse(reg.reassignEndTime) > Date.now()) {
        reassignEndTime = reg.reassignEndTime;
      }
    } catch(e) { console.log(e); }
    
    if(Date.now() - getAttemptEndTime(test, answersheet.startTime, reassignEndTime) > 10*1000) {
      let updateData = { answers: req.body.answers, completed: true };
      if (req.body.timeSpent) updateData.timeSpent = sanitizeTrackingNumArray(req.body.timeSpent);
      if (req.body.revisitCounts) updateData.revisitCounts = sanitizeTrackingNumArray(req.body.revisitCounts);
      answersheetModel.findByIdAndUpdate(req.body.answersheetid, updateData)
      .then(()=>{
        console.log("answer sheet marked compeleted for test "+test._id+" user "+creator._id);
        res.json({
          success : true,
          message : "Test is completed"
        })
        calculateMarks(test.questions,  req.body.answers, answersheet._id, test.examFormat || test.targetClass?.examType);
      })
      .catch((err)=>{
        console.log(err);
        console.log("could not mark answersheet completed");
      })
    } else {
      let updateData = { answers: req.body.answers, completed: true };
      if (req.body.timeSpent) updateData.timeSpent = sanitizeTrackingNumArray(req.body.timeSpent);
      if (req.body.revisitCounts) updateData.revisitCounts = sanitizeTrackingNumArray(req.body.revisitCounts);
      answersheetModel.findByIdAndUpdate(req.body.answersheetid, updateData)
      .then(()=>{
        res.json({
          success : true,
          message : "Test is completed"
        })
        calculateMarks(test.questions,  req.body.answers, answersheet._id, test.examFormat || test.targetClass?.examType);
      }).catch((err)=>{
        console.log(err);
        console.log("could not update answers and complete test");
      })
    }
    
  } else {
    res.json({
      success : false,
      message : "Answersheet not found"
    })
  }
}



module.exports = {
  startTestForStudent,
  getQuestionsAndSetStartTime,
  saveAnswer,
  saveAnswerandEndTest
}
