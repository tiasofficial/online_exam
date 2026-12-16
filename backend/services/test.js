var mongoose = require('mongoose');
var testModel = require('../models/test');
var questionModel = require('../models/question');
const testRegistrationModel = require('../models/testRegistration');
const classModel = require('../models/class');
const subjectModel = require('../models/subject');
const { uploadFile, deleteFile } = require('./cloudinary');
const { getSection } = require('./examScoring');

const getJeeAdvancedSubject = (format, questionIndex) => {
  if (!['JEE-Advanced-Paper-1', 'JEE-Advanced-Paper-2'].includes(format)) return null;
  const questionsPerSubject = format === 'JEE-Advanced-Paper-1' ? 16 : 18;
  return ['Mathematics', 'Physics', 'Chemistry'][Math.floor(questionIndex / questionsPerSubject)] || null;
};

/**
 * Resolve clean, deduplicated subject display names from populated or queried subject docs.
 * Normalizes Math/Maths -> Mathematics (and Bio -> Biology) when duplicates exist or for JEE/NEET classes.
 */
var formatSubjectNames = (subjectDocs, targetClass) => {
  if (!Array.isArray(subjectDocs) || subjectDocs.length === 0) return [];

  const classExamType = ((targetClass && (targetClass.examType || targetClass.name)) || '').toLowerCase();
  const isJee = classExamType.includes('jee');
  const isNeet = classExamType.includes('neet');

  const rawNames = subjectDocs
    .map(s => (s && (s.name || s.subject) ? String(s.name || s.subject).trim() : ''))
    .filter(Boolean);

  const hasExplicitMathematics = rawNames.some(n => n.toLowerCase() === 'mathematics');
  const hasExplicitBiology = rawNames.some(n => n.toLowerCase() === 'biology');

  const seen = new Set();
  const normalized = [];

  for (const name of rawNames) {
    const lower = name.toLowerCase();
    let display = name;
    if ((isJee || hasExplicitMathematics) && (lower === 'math' || lower === 'maths' || lower === 'mathematics')) {
      display = 'Mathematics';
    } else if ((isNeet || hasExplicitBiology) && (lower === 'bio' || lower === 'biology')) {
      display = 'Biology';
    }
    const key = display.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(display);
    }
  }

  if (isJee || isNeet) {
    const order = isJee
      ? ['physics', 'chemistry', 'mathematics']
      : ['physics', 'chemistry', 'biology'];
    normalized.sort((a, b) => {
      const ia = order.indexOf(a.toLowerCase());
      const ib = order.indexOf(b.toLowerCase());
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });
  }

  return normalized;
};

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

var generateTestpaper =  async(subjects, maxmarks, queTypes) => {
  templist = [];
  quelist = [];
  anslist = [];
  totalMarks = 0;
  try {
    const allQuestions = await questionModel.find({status:true,subject:{$in:subjects},marks:{$in:queTypes}});
    for(var x in allQuestions) {
      totalMarks += allQuestions[x].marks;
    }
    if(totalMarks<maxmarks) {
      console.log('not enough question for subjects');
    } else {
      var remaining = maxmarks;
      var qIndexSet = new Set();
      while(remaining>0) {
        var i = Math.floor(Math.random()*allQuestions.length);
        if(qIndexSet.has(i) || allQuestions[i].marks > remaining) {
          continue;
        } else {
          qIndexSet.add(i);
          quelist.push(allQuestions[i]._id);
          anslist.push(allQuestions[i].answer);
          remaining -= allQuestions[i].marks;
        }
      }
    }
    return {quelist,anslist};
  } catch(err) {
    console.log(err);
    return {quelist,anslist};
  }
  
}

var createTest = async (req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'TEACHER') {
    return res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  }

  req.check('title','Empty Title').notEmpty();
  req.check('startTime','Invalid Start Time').notEmpty();
  req.check('endTime','Invalid End Time').notEmpty();
  req.check('duration','Invalid duration').notEmpty();
  if (req.body.regStartTime || req.body.regEndTime) {
    req.check('regStartTime','Invalid registration start time').notEmpty();
    req.check('regEndTime','Invalid registration end time').notEmpty();
  }
  req.check('resultTime','Invalid result time').notEmpty();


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

  let examFormat = req.body.examFormat;
  if (!examFormat && req.body.targetClass) {
    const targetClass = await classModel.findById(req.body.targetClass);
    if (targetClass && targetClass.examType) examFormat = targetClass.examType;
  }
  var tempdata = new testModel({
    title : req.body.title,
    maxmarks : 0, // Will be updated as questions are added
    questions : [],
    subjects : req.body.subjects,
    startTime : req.body.startTime,
    endTime : req.body.endTime,
    duration : req.body.duration,
    regStartTime : req.body.regStartTime,
    regEndTime : req.body.regEndTime,
    resultTime : req.body.resultTime,
    targetClass : req.body.targetClass,
    examFormat: examFormat || undefined,
    targetSubject : req.body.targetSubject,
    createdBy : creator._id
  })
  if (creator.organizationId) {
    tempdata.organizationId = creator.organizationId;
  }
  tempdata.save(async (err, savedTest)=>{
    if (err){
      console.log(err);
      res.status(500).json({
        success : false,
        message : "Unable to create test"
      })
    } else {
      if (req.body.assignedStudents && req.body.assignedStudents.length > 0) {
        const assignments = req.body.assignedStudents.map(studentId => ({
          test: savedTest._id,
          user: studentId
        }));
        try {
          await testRegistrationModel.insertMany(assignments);
        } catch (regErr) {
          console.log("Error registering students:", regErr);
        }
      }
      res.json({
        success : true,
        message : 'Test created successfully!',
        testId: savedTest._id
      })
    }
  })
}

var updateStatus = (test,correctStatus) => {
  
  if(correctStatus !== test.status) {
    console.log(correctStatus + " "+ test.status)

    testModel.findByIdAndUpdate(test._id,{status : correctStatus})
    .then((updated)=>{
      console.log("updated status of test "+updated._id+" to "+correctStatus);
    }).catch((err)=>{
      console.log('Error in status update');
      console.log(err);
    })
  }
}

var getAllTest = (req,res,next) => {
  var creator = req.user || null;
  if(creator == null) {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  }

  try {
    var orgId = req.user && req.user.usertype === 'TEACHER' ? (req.user.organizationId || null) : null;
    var query = req.user && req.user.usertype === 'TEACHER' ? { organizationId: orgId } : {};
    testModel.find(query).populate('targetClass').sort({startTime:-1})
    .then((result)=>{
      for(x in result) {
        var correctStatus = getTestStatus(result[x]);
        if (correctStatus !== result[x].status) {
          updateStatus(result[x],correctStatus);
          result[x].status = correctStatus;
        }
      }
      res.json({
        success : true,
        testlist : result.map(v=>({_id:v._id,title:v.title,status: v.status, subjects: v.subjects, targetClass: v.targetClass}))
      })
    })

  } catch(err) {
    console.log(err);
    res.json({
      success : false,
      testlist : []
    })
  }
  
}

var testRegistration = (req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  } 

  req.check('testid','empty test id').notEmpty();

  var errors = req.validationErrors()
  if(errors) {
    console.log(errors);
    res.json({
      success : false,
      message : 'Invalid inputs',
      errors : errors
    })
    return;
  }

    testModel.findById({_id:req.body.testid})
    .then(result => {
      var correctStatus = getTestStatus(result);
      if(correctStatus !== result.status) {
        updateStatus(result,correctStatus);
        result.status = correctStatus;
      }
      if(result.status !== 'REGISTRATION_STARTED') {
        res.json({
          success : false,
          message : 'Test Registration are not open'
        })
      } else {
        testRegistrationModel.find({user:creator._id,test:req.body.testid})
        .then(testRegFind=>{
          if(testRegFind.length > 0) {
            console.log(testRegFind);
            res.json({
              success : false,
              message : 'your registration for test is done'
            })
          } else {
            var tempdata = new testRegistrationModel({
              test : req.body.testid,
              user : creator._id
            })
            tempdata.save().then(()=>{
              res.json({
                success : true,
                message : 'Test Registration success'
              })})
              .catch(err=>{
                res.json({
                  success : false,
                  message : 'Test Registration failed'
                })
              })
            
          }
        })
      }

    }).catch(err=> {
      console.log(err);
      res.json({
        success : false
      })
    })
}

var getAllTestWithStudentRegisterCheck = async(req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
    return;
  }

  var studentClasses = await classModel.find({ students: creator._id }, { _id: 1 });
  var classIds = studentClasses.map(c => c._id);

  // Fetch registrations first so we can include assigned tests in the query
  var registeredList = await testRegistrationModel.find({user:creator._id},{test:1}).catch(err=>{
    console.log(err);
    res.json({
      success : false,
      message : 'Internal server error'
    });
    return;
  });
  var registeredTestIds = registeredList ? registeredList.map(reg => reg.test) : [];

  var tests = await testModel.find({ 
    organizationId: creator.organizationId, 
    $or: [
      { _id: { $in: registeredTestIds } },
      { targetClass: { $in: classIds } }, 
      { targetClass: null }
    ] 
  }).populate('targetClass').sort({startTime:1}).catch(err=>{
    console.log(err);
    res.json({
      success : false,
      message : 'Internal server error'
    });
    return;
  });

  if (!tests) return;

  var candidateTestIds = tests.map(t => t._id);
  var testsWithAnyRegistrations = await testRegistrationModel.distinct('test', { test: { $in: candidateTestIds } });
  var testsWithAnyRegSet = new Set(testsWithAnyRegistrations.map(id => id.toString()));

  var testlist = [];

  for(let x = 0; x < tests.length; x++) {
    var correctStatus = getTestStatus(tests[x]);
    if (correctStatus !== tests[x].status) {
      updateStatus(tests[x],correctStatus);
      tests[x].status = correctStatus;
    }
    var testIdStr = tests[x]._id.toString();
    var hasAnyAssignments = testsWithAnyRegSet.has(testIdStr);
    var isReg = registeredList.find((test,index)=>(test.test.toString() == testIdStr));

    if (hasAnyAssignments) {
      // If the test has explicit student assignments, unassigned students must NOT see it
      if (!isReg) {
        continue;
      }
    } else {
      // No explicit assignments yet: verify class enrollment if targetClass is set
      if (tests[x].targetClass) {
        var targetClassIdStr = (tests[x].targetClass._id || tests[x].targetClass).toString();
        var isEnrolled = classIds.some(cId => cId.toString() === targetClassIdStr);
        if (!isEnrolled) {
          continue;
        }
      }
    }

    testlist.push({
      _id : tests[x]._id,
      title : tests[x].title,
      status : tests[x].status,
      isRegistered : (isReg!==undefined) || !tests[x].regStartTime,
      startTime : tests[x].startTime,
      endTime : tests[x].endTime,
      regStartTime : tests[x].regStartTime,
      regEndTime : tests[x].regEndTime,
      resultTime : tests[x].resultTime,
      maxmarks : tests[x].maxmarks,
      duration : tests[x].duration,
      targetClass: tests[x].targetClass
    });
  }

  res.json({
    success : true,
    testlist : testlist
  })
}

var getUpcomingTestforStudent = async(req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
    return;
  }

  var studentClasses = await classModel.find({ students: creator._id }, { _id: 1 });
  var classIds = studentClasses.map(c => c._id);

  var registeredList = await testRegistrationModel.find({user:creator._id}).catch(err=>{
    console.log(err);
    res.json({
      success : false,
      message : 'Internal server error'
    });
    return;
  });

  if (!registeredList) return;

  var registeredTestIds = registeredList.map(reg => reg.test);
  var reassignedTestIds = registeredList
    .filter(reg => reg.reassignEndTime && new Date(reg.reassignEndTime).getTime() > Date.now())
    .map(reg => reg.test);

  var tests = await testModel.find({ 
    organizationId: creator.organizationId, 
    $or: [
      { endTime:{$gt:Date.now()} },
      { _id: { $in: reassignedTestIds } }
    ],
    $and: [{ 
      $or: [
        { _id: { $in: registeredTestIds } },
        { targetClass: { $in: classIds } }, 
        { targetClass: null }
      ] 
    }]
  }).populate('targetClass').sort({startTime:1}).catch(err=>{
    console.log(err);
    res.json({
      success : false,
      message : 'Internal server error'
    });
    return;
  });

  if (!tests) return;

  var candidateTestIds = tests.map(t => t._id);
  var testsWithAnyRegistrations = await testRegistrationModel.distinct('test', { test: { $in: candidateTestIds } });
  var testsWithAnyRegSet = new Set(testsWithAnyRegistrations.map(id => id.toString()));

  var testlist = [];

  for(let x = 0; x < tests.length; x++) {
    var correctStatus = getTestStatus(tests[x]);
    if (correctStatus !== tests[x].status) {
      updateStatus(tests[x],correctStatus);
      tests[x].status = correctStatus;
    }
    var testIdStr = tests[x]._id.toString();
    var hasAnyAssignments = testsWithAnyRegSet.has(testIdStr);
    var regEntry = registeredList.find((test,index)=>(test.test.toString() == testIdStr));

    if (hasAnyAssignments) {
      // Test has explicit student assignments: unassigned students must NOT see it
      if (!regEntry) {
        continue;
      }
    } else {
      // No explicit assignments yet
      if (tests[x].targetClass) {
        var targetClassIdStr = (tests[x].targetClass._id || tests[x].targetClass).toString();
        var isEnrolled = classIds.some(cId => cId.toString() === targetClassIdStr);
        if (!isEnrolled) {
          continue;
        }
      }
      if (tests[x].regStartTime && !regEntry) {
        continue;
      }
    }

    testlist.push({
      _id : tests[x]._id,
      title : tests[x].title,
      status : tests[x].status,
      startTime : tests[x].startTime,
      endTime : regEntry && regEntry.reassignEndTime && new Date(regEntry.reassignEndTime).getTime() > Date.now() ? regEntry.reassignEndTime : tests[x].endTime,
      resultTime : tests[x].resultTime,
      maxmarks : tests[x].maxmarks,
      duration : tests[x].duration,
      targetClass: tests[x].targetClass
    });
  }

  res.json({
    success : true,
    upcomingtestlist : testlist
  })
}

var getTestDetailsFromId = async (req,res,next) => {
  var creator = req.user || null;
  if(creator == null) {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
    return;
  }

  req.check('testid','empty test id').notEmpty();
  var errors = req.validationErrors()
  if(errors) {
    console.log(errors);
    res.json({
      success : false,
      message : 'Invalid inputs',
      errors : errors
    })
    return;
  }

  try {
    const test = await testModel.findById(req.body.testid).populate('targetClass', 'name examType');
    if(test) {
      var correctStatus = getTestStatus(test);
      if(correctStatus !== test.status) {
        updateStatus(test,correctStatus);
        test.status = correctStatus;
      }
      if(req.user.usertype == 'STUDENT') {
        const hasAnyAssignments = await testRegistrationModel.exists({ test: test._id });
        const reg = await testRegistrationModel.findOne({ test: test._id, user: creator._id });

        if (hasAnyAssignments) {
          if (!reg) {
            return res.json({
              success: false,
              message: "You are not assigned to this test"
            });
          }
        } else if (test.targetClass) {
          const classObj = await classModel.findById(test.targetClass._id || test.targetClass);
          const isEnrolled = classObj && classObj.students && classObj.students.some(s => s.toString() === creator._id.toString());
          if (!isEnrolled) {
            return res.json({
              success: false,
              message: "You are not enrolled in the class for this test"
            });
          }
        }

        var effectiveStatus = test.status;
        var effectiveEndTime = test.endTime;
        if (reg && reg.reassignEndTime && new Date(reg.reassignEndTime).getTime() > Date.now()) {
          // Student is within their reassigned time window - let them take the test
          effectiveStatus = 'TEST_STARTED';
          effectiveEndTime = reg.reassignEndTime;
        }
        return res.json({
          success : true,
          test : {
            _id : test._id,
            title : test.title,
            status : effectiveStatus,
            startTime : test.startTime,
            endTime : effectiveEndTime,
            regStartTime : test.regStartTime,
            regEndTime : test.regEndTime,
            resultTime : test.resultTime,
            maxmarks : test.maxmarks,
            duration : test.duration
          }
        });
      } else {
        const subjectDocs = (test.subjects && test.subjects.length > 0)
          ? await subjectModel.find({ _id: { $in: test.subjects } }, { name: 1 })
          : [];
        const subjectNames = formatSubjectNames(subjectDocs, test.targetClass);
        return res.json({
          success : true,
          test : {
            _id : test._id,
            title : test.title,
            status : test.status,
            startTime : test.startTime,
            endTime : test.endTime,
            regStartTime : test.regStartTime,
            regEndTime : test.regEndTime,
            resultTime : test.resultTime,
            maxmarks : test.maxmarks,
            duration : test.duration,
            subjects : test.subjects,
            subjectNames : subjectNames,
            queTypes : test.queTypes
          }
        });
      }
    } else {
      return res.json({
        success : false,
        message : 'test id not found'
      });
    }
  } catch(err) {
    console.log(err);
    return res.json({
      success : false,
      message : 'Internal server error'
    });
  }
}



var getTestQuestionsForTeacher = async(req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'TEACHER') {
    res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
    return;
  }

  req.check('testid','empty test id').notEmpty();
  var errors = req.validationErrors()
  if(errors) {
    res.json({
      success : false,
      message : 'Invalid inputs',
      errors : errors
    })
    return;
  }

  try {
    var test = await testModel.findById({_id:req.body.testid}).populate({ path: 'targetClass', populate: { path: 'subjects' } });
    if(test) {
      var ques = await questionModel.find({_id:{$in:test.questions}}).populate('subject');
      var questions = [];
      for(var i in test.questions) {
        for(var j in ques) {
          if(test.questions[i].toString() === ques[j]._id.toString()) {
            questions.push(ques[j]);
            break;
          }
        }
      }
      res.json({
        success : true,
        testTitle: test.title,
        maxmarks: test.maxmarks,
        duration: test.duration,
        examFormat: test.examFormat || (test.targetClass && test.targetClass.examType) || null,
        totalQuestions : questions.length,
        questions : questions.map(x=>({ 
          _id:x._id,
          body:x.body,
          bodyImage: x.bodyImage,
          options:x.options,
          optionImages: x.optionImages,
          answer:x.answer,
          questionType: x.questionType,
          marks : x.marks,
          subject: x.subject,
          subjectName: x.subject && x.subject.name ? x.subject.name : '',
          explanation: x.explanation,
          explanationImage: x.explanationImage,
          difficulty: x.difficulty,
          isPyq: x.isPyq,
          pyqTag: x.pyqTag
        })),
        targetClassName: test.targetClass ? (test.targetClass.examType || test.targetClass.name) : null,
        targetClassSubjects: test.targetClass?.subjects || []
      });
    } else {
      res.json({
        success : false,
        message : 'test id not found'
      });
    }
  } catch(err) {
    console.log(err);
    res.json({
      success : false,
      message : 'Internal server error'
    });
  }
}

var deleteTest = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  try {
    const testid = req.body.testid;
    const test = await testModel.findById(testid);
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }

    const fs = require('fs');
    const path = require('path');
    const questions = await questionModel.find({ _id: { $in: test.questions } });

    for (const q of questions) {
      if (q.bodyImage) {
        if (q.bodyImage.startsWith('/uploads/')) {
          const filePath = path.join(__dirname, '../public', q.bodyImage);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } else if (q.bodyImage.includes('res.cloudinary.com')) {
          await deleteFile(q.bodyImage);
        }
      }

      if (q.optionImages && q.optionImages.length > 0) {
        for (const optImg of q.optionImages) {
          if (optImg) {
            if (optImg.startsWith('/uploads/')) {
              const filePath = path.join(__dirname, '../public', optImg);
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            } else if (optImg.includes('res.cloudinary.com')) {
              await deleteFile(optImg);
            }
          }
        }
      }

      if (q.explanationImage) {
        if (q.explanationImage.startsWith('/uploads/')) {
          const filePath = path.join(__dirname, '../public', q.explanationImage);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } else if (q.explanationImage.includes('res.cloudinary.com')) {
          await deleteFile(q.explanationImage);
        }
      }
    }

      await questionModel.deleteMany({ _id: { $in: test.questions } });
      
      if (test.poster) {
        if (test.poster.startsWith('/uploads/')) {
          const filePath = path.join(__dirname, '../public', test.poster);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } else if (test.poster.includes('res.cloudinary.com')) {
          await deleteFile(test.poster);
        }
      }
      
      await testModel.findByIdAndDelete(testid);
      await testRegistrationModel.deleteMany({ test: testid });
      res.json({ success: true, message: "Test and all associated files deleted successfully" });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error deleting test" });
  }
}

var assignStudentsToTest = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  try {
    const { testid, studentIds } = req.body;
    // Clear existing assignments for this test
    await testRegistrationModel.deleteMany({ test: testid });
    
    // Insert new assignments
    const assignments = studentIds.map(studentId => ({
      test: testid,
      user: studentId
    }));
    if (assignments.length > 0) {
      await testRegistrationModel.insertMany(assignments);
    }
    res.json({ success: true, message: "Students assigned successfully" });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error assigning students" });
  }
}

var getAssignedStudents = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  try {
    const testid = req.body.testid || req.body.testId;
    if (!testid) {
      return res.status(400).json({ success: false, message: "Test ID is required" });
    }
    const test = await testModel.findById(testid);
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }

    const answersheetModel = require('../models/answersheet');
    const userModel = require('../models/user');
    
    // 1. Get explicit test registrations
    const registrations = await testRegistrationModel.find({ test: testid }).populate('user');
    
    // 2. Get any answersheets (students who started or completed)
    const answersheets = await answersheetModel.find({ test: testid }).populate('student');

    const studentMap = new Map();

    if (registrations.length > 0) {
      // Explicit assignments exist: ONLY include registered students (and any existing answersheets)
      registrations.forEach(reg => {
        if (reg.user && reg.user._id) {
          studentMap.set(reg.user._id.toString(), {
            user: reg.user,
            reassignEndTime: reg.reassignEndTime || null
          });
        }
      });
      answersheets.forEach(sheet => {
        if (sheet.student && sheet.student._id) {
          const id = sheet.student._id.toString();
          if (!studentMap.has(id)) {
            studentMap.set(id, {
              user: sheet.student,
              reassignEndTime: null
            });
          }
        }
      });
    } else {
      // No explicit assignments yet: fallback to target class students, or org students
      let classStudents = [];
      if (test.targetClass) {
        const cls = await classModel.findById(test.targetClass).populate('students');
        if (cls && cls.students) {
          classStudents = cls.students;
        }
      }

      if (classStudents.length > 0) {
        classStudents.forEach(st => {
          if (st && st._id) {
            studentMap.set(st._id.toString(), {
              user: st,
              reassignEndTime: null
            });
          }
        });
      } else {
        const orgQuery = { usertype: 'STUDENT' };
        if (req.user.organizationId) {
          orgQuery.organizationId = req.user.organizationId;
        }
        const orgStudents = await userModel.find(orgQuery);
        orgStudents.forEach(st => {
          if (st && st._id) {
            studentMap.set(st._id.toString(), {
              user: st,
              reassignEndTime: null
            });
          }
        });
      }
    }

    const answersheetMap = new Map();
    answersheets.forEach(a => {
      if (a.student && a.student._id) {
        answersheetMap.set(a.student._id.toString(), a);
      }
    });

    const studentsData = Array.from(studentMap.values()).map((item) => {
      const u = item.user;
      if (!u || !u._id) return null;
      const sheet = answersheetMap.get(u._id.toString());
      return {
        id: u._id,
        name: u.username || u.name || "Student",
        email: u.email || "",
        completed: sheet ? sheet.completed : false,
        started: sheet ? !!sheet.startTime : false,
        score: sheet ? (sheet.score !== undefined ? sheet.score : 0) : 0,
        reassignEndTime: item.reassignEndTime || null
      };
    }).filter(Boolean);

    const studentIds = Array.from(studentMap.keys());
    res.json({ success: true, studentsData: studentsData, studentIds: studentIds });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error fetching assigned students" });
  }
}

var addExamQuestion = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }

  try {
    const { testId, body, option1, option2, option3, option4, answer, questionType, marks, targetSubject, explanation, difficulty, isPyq, pyqTag } = req.body;
    
    // Process uploaded images
    let bodyImage = null;
    let explanationImage = null;
    let optionImages = ['', '', '', ''];

    let answerMissing = false;
    if (questionType === 'NUMERICAL') {
      answerMissing = !answer && answer !== 0;
    } else if (questionType === 'MULTIPLE') {
      answerMissing = Array.isArray(answer) ? answer.length === 0 : (typeof answer !== 'string' || answer.trim() === '');
    } else {
      answerMissing = !answer;
      if (typeof answer === 'string' && answer.trim() === '') {
        const matchesOpt1 = answer === option1 && req.files && req.files['optImg1'];
        const matchesOpt2 = answer === option2 && req.files && req.files['optImg2'];
        const matchesOpt3 = answer === option3 && req.files && req.files['optImg3'];
        const matchesOpt4 = answer === option4 && req.files && req.files['optImg4'];
        
        if (!matchesOpt1 && !matchesOpt2 && !matchesOpt3 && !matchesOpt4) {
          answerMissing = true;
        }
      }
    }

    if (answerMissing) {
      return res.status(400).json({ success: false, message: "A valid correct answer must be provided." });
    }
    
    if (req.files) {
      if (req.files['bodyImage']) bodyImage = await uploadFile(req.files['bodyImage'][0].buffer, req.files['bodyImage'][0].originalname, req.files['bodyImage'][0].mimetype);
      if (req.files['explanationImage']) explanationImage = await uploadFile(req.files['explanationImage'][0].buffer, req.files['explanationImage'][0].originalname, req.files['explanationImage'][0].mimetype);
      if (req.files['optImg1']) optionImages[0] = await uploadFile(req.files['optImg1'][0].buffer, req.files['optImg1'][0].originalname, req.files['optImg1'][0].mimetype);
      if (req.files['optImg2']) optionImages[1] = await uploadFile(req.files['optImg2'][0].buffer, req.files['optImg2'][0].originalname, req.files['optImg2'][0].mimetype);
      if (req.files['optImg3']) optionImages[2] = await uploadFile(req.files['optImg3'][0].buffer, req.files['optImg3'][0].originalname, req.files['optImg3'][0].mimetype);
      if (req.files['optImg4']) optionImages[3] = await uploadFile(req.files['optImg4'][0].buffer, req.files['optImg4'][0].originalname, req.files['optImg4'][0].mimetype);
    }

    // Fetch test to determine class and auto-assign subject if needed
    const test = await testModel.findById(testId).populate({
      path: 'targetClass',
      populate: { path: 'subjects' }
    });
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }
    
    let finalSubject = targetSubject;
    if (finalSubject && typeof finalSubject === 'string' && !mongoose.Types.ObjectId.isValid(finalSubject)) {
      // If targetSubject was sent as a subject name string instead of an ObjectId
      req.body.subjectName = finalSubject;
      finalSubject = null;
    }

    const classExamType = test.targetClass ? (test.targetClass.examType || null) : null;
    const format = test.examFormat || classExamType;
    const questionIndex = test.questions.length;
    const advancedSubject = getJeeAdvancedSubject(format, questionIndex);
    if (advancedSubject) finalSubject = null;
    const advancedSection = getSection(format, questionIndex);
    const finalQuestionType = advancedSection ? advancedSection.type : (questionType || 'SINGLE');
    const finalMarks = advancedSection ? advancedSection.positive : parseInt(marks);
    if (!finalSubject) {
      let subjName = advancedSubject || (req.body.subjectName ? req.body.subjectName.trim() : null);
      let qIndex = advancedSubject ? questionIndex : (req.body.questionIndex !== undefined && req.body.questionIndex !== ''
        ? parseInt(req.body.questionIndex)
        : test.questions.length);

      if (!subjName && format === 'JEE-Mains') {
        subjName = 'Physics';
        if (qIndex >= 25 && qIndex < 50) subjName = 'Chemistry';
        if (qIndex >= 50) subjName = 'Mathematics';
      } else if (!subjName && format === 'NEET') {
        subjName = 'Physics';
        if (qIndex >= 45 && qIndex < 90) subjName = 'Chemistry';
        if (qIndex >= 90) subjName = 'Biology';
      }

      if (subjName) {
        const mathAliases = ['Mathematics', 'Maths', 'Math'];
        const bioAliases = ['Biology', 'Bio'];
        const isMath = mathAliases.some(a => a.toLowerCase() === subjName.toLowerCase());
        const isBio = bioAliases.some(a => a.toLowerCase() === subjName.toLowerCase());

        let targetAliases = [subjName];
        if (isMath) targetAliases = mathAliases;
        else if (isBio) targetAliases = bioAliases;

        // 1. Try to find in class subjects first
        let subj = test.targetClass && test.targetClass.subjects && test.targetClass.subjects.find(s => {
          const sName = ((s && (s.name || s.subject)) || '').trim().toLowerCase();
          return targetAliases.some(a => a.toLowerCase() === sName);
        });

        if (subj) {
          finalSubject = subj._id;
        } else {
          // 2. Try to find in database (case-insensitive & whitespace tolerant)
          const regexPattern = '^\\s*(' + targetAliases.join('|') + ')\\s*$';
          const orgId = req.user.organizationId || test.organizationId || null;
          let dbSubj = await subjectModel.findOne({
            name: { $regex: new RegExp(regexPattern, 'i') },
            ...(orgId ? { organizationId: orgId } : {})
          });

          if (!dbSubj) {
            // Also search database without organization filter
            dbSubj = await subjectModel.findOne({
              name: { $regex: new RegExp(regexPattern, 'i') }
            });
          }

          if (!dbSubj) {
            // 3. Auto-create subject in database so question upload never breaks
            try {
              dbSubj = await subjectModel.create({
                name: subjName,
                status: true,
                createdBy: req.user._id,
                organizationId: orgId || undefined
              });
            } catch (createErr) {
              dbSubj = await subjectModel.findOne({
                name: { $regex: new RegExp(regexPattern, 'i') }
              });
            }
          }

          if (dbSubj) {
            finalSubject = dbSubj._id;
            // Link newly found/created subject to the class
            if (test.targetClass && test.targetClass._id) {
              await classModel.findByIdAndUpdate(test.targetClass._id, { $addToSet: { subjects: dbSubj._id } });
            }
          } else if (test.targetClass && test.targetClass.subjects && test.targetClass.subjects.length > 0) {
            finalSubject = test.targetClass.subjects[0]._id;
          }
        }
      }
    }

    if (!finalSubject) {
      // Fallback: check if test itself has subjects or any active subject in DB
      if (test.subjects && test.subjects.length > 0) {
        finalSubject = test.subjects[0];
      } else {
        const anySubj = await subjectModel.findOne({ status: true });
        if (anySubj) finalSubject = anySubj._id;
      }
    }

    if (!finalSubject) {
      return res.status(400).json({ success: false, message: "Subject is required and could not be determined automatically." });
    }

    // Enforce max question limits per exam type
    if (classExamType === 'JEE-Mains' && test.questions.length >= 75) {
        return res.json({ success: false, message: "JEE-Mains test can only have a maximum of 75 questions." });
    }
    if (classExamType === 'NEET' && test.questions.length >= 180) {
        return res.json({ success: false, message: "NEET test can only have a maximum of 180 questions." });
    }
    if (format === 'JEE-Advanced-Paper-1' && test.questions.length >= 48) return res.json({ success: false, message: "JEE Advanced Paper 1 has 48 questions (16 per subject)." });
    if (format === 'JEE-Advanced-Paper-2' && test.questions.length >= 54) return res.json({ success: false, message: "JEE Advanced Paper 2 has 54 questions (18 per subject)." });

    // Create the new question
    const newQuestion = new questionModel({
      body: body || ' ', // ensure it's not empty if there's only an image
      bodyImage: bodyImage || '',
      options: [option1 || ' ', option2 || ' ', option3 || ' ', option4 || ' '],
      optionImages: optionImages,
      answer: answer,
      questionType: finalQuestionType,
      marks: finalMarks,
      subject: finalSubject, // Assigned dynamically
      difficulty: difficulty || 'MEDIUM',
      isPyq: isPyq === 'true' || isPyq === true,
      pyqTag: pyqTag || '',
      explanation: explanation || '',
      explanationImage: explanationImage || '',
      createdBy: req.user._id,
      status: true
    });

    const savedQuestion = await newQuestion.save();

    test.questions.push(savedQuestion._id);
    test.maxmarks += savedQuestion.marks;
    await test.save();

    res.json({ success: true, message: "Question added successfully", question: savedQuestion });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "DB Error: " + err.message });
  }
}

var editExamQuestion = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }

  try {
    const { questionId, testId, body, option1, option2, option3, option4, answer, questionType, marks, explanation, difficulty, isPyq, pyqTag, subjectName } = req.body;
    
    const question = await questionModel.findById(questionId);
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found" });
    }

    const test = await testModel.findById(testId).populate({
      path: 'targetClass',
      populate: { path: 'subjects' }
    });
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }
    const questionIndex = test.questions.findIndex(id => id.toString() === questionId.toString());
    const format = test.examFormat || (test.targetClass && test.targetClass.examType);
    const sectionRules = getSection(format, questionIndex);
    const finalQuestionType = sectionRules ? sectionRules.type : (questionType || 'SINGLE');
    const finalMarks = sectionRules ? sectionRules.positive : parseInt(marks);

    let answerMissing = false;
    if (finalQuestionType === 'NUMERICAL') {
      answerMissing = !answer && answer !== 0;
    } else if (finalQuestionType === 'MULTIPLE') {
      answerMissing = Array.isArray(answer) ? answer.length === 0 : (typeof answer !== 'string' || answer.trim() === '');
    } else {
      answerMissing = !answer;
      if (typeof answer === 'string' && answer.trim() === '') {
        const matchesOpt1 = answer === option1 && ((req.files && req.files['optImg1']) || (question.optionImages && question.optionImages[0]));
        const matchesOpt2 = answer === option2 && ((req.files && req.files['optImg2']) || (question.optionImages && question.optionImages[1]));
        const matchesOpt3 = answer === option3 && ((req.files && req.files['optImg3']) || (question.optionImages && question.optionImages[2]));
        const matchesOpt4 = answer === option4 && ((req.files && req.files['optImg4']) || (question.optionImages && question.optionImages[3]));
        
        if (!matchesOpt1 && !matchesOpt2 && !matchesOpt3 && !matchesOpt4) {
          answerMissing = true;
        }
      }
    }

    if (answerMissing) {
      return res.status(400).json({ success: false, message: "A valid correct answer must be provided." });
    }

    let diffMarks = finalMarks - question.marks;
    
    if (!question.optionImages || question.optionImages.length < 4) {
      question.optionImages = [
        question.optionImages?.[0] || '', 
        question.optionImages?.[1] || '', 
        question.optionImages?.[2] || '', 
        question.optionImages?.[3] || ''
      ];
    }

    // Process uploaded images
    if (req.files) {
      let imagesModified = false;
        if (req.files['bodyImage']) {
          if (question.bodyImage && question.bodyImage.includes('res.cloudinary.com')) {
            await deleteFile(question.bodyImage);
          } else if (question.bodyImage && question.bodyImage.startsWith('/uploads/')) {
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '../public', question.bodyImage);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          }
          question.bodyImage = await uploadFile(req.files['bodyImage'][0].buffer, req.files['bodyImage'][0].originalname, req.files['bodyImage'][0].mimetype);
        }
      if (req.files['explanationImage']) {
        if (question.explanationImage && question.explanationImage.includes('res.cloudinary.com')) {
          await deleteFile(question.explanationImage);
        } else if (question.explanationImage && question.explanationImage.startsWith('/uploads/')) {
          const fs = require('fs');
          const path = require('path');
          const filePath = path.join(__dirname, '../public', question.explanationImage);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        question.explanationImage = await uploadFile(req.files['explanationImage'][0].buffer, req.files['explanationImage'][0].originalname, req.files['explanationImage'][0].mimetype);
      }
        if (req.files['optImg1']) {
          if (question.optionImages[0] && question.optionImages[0].includes('res.cloudinary.com')) {
            await deleteFile(question.optionImages[0]);
          } else if (question.optionImages[0] && question.optionImages[0].startsWith('/uploads/')) {
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '../public', question.optionImages[0]);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          }
          question.optionImages[0] = await uploadFile(req.files['optImg1'][0].buffer, req.files['optImg1'][0].originalname, req.files['optImg1'][0].mimetype);
          imagesModified = true;
        }
        if (req.files['optImg2']) {
          if (question.optionImages[1] && question.optionImages[1].includes('res.cloudinary.com')) {
            await deleteFile(question.optionImages[1]);
          } else if (question.optionImages[1] && question.optionImages[1].startsWith('/uploads/')) {
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '../public', question.optionImages[1]);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          }
          question.optionImages[1] = await uploadFile(req.files['optImg2'][0].buffer, req.files['optImg2'][0].originalname, req.files['optImg2'][0].mimetype);
          imagesModified = true;
        }
        if (req.files['optImg3']) {
          if (question.optionImages[2] && question.optionImages[2].includes('res.cloudinary.com')) {
            await deleteFile(question.optionImages[2]);
          } else if (question.optionImages[2] && question.optionImages[2].startsWith('/uploads/')) {
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '../public', question.optionImages[2]);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          }
          question.optionImages[2] = await uploadFile(req.files['optImg3'][0].buffer, req.files['optImg3'][0].originalname, req.files['optImg3'][0].mimetype);
          imagesModified = true;
        }
        if (req.files['optImg4']) {
          if (question.optionImages[3] && question.optionImages[3].includes('res.cloudinary.com')) {
            await deleteFile(question.optionImages[3]);
          } else if (question.optionImages[3] && question.optionImages[3].startsWith('/uploads/')) {
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '../public', question.optionImages[3]);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          }
          question.optionImages[3] = await uploadFile(req.files['optImg4'][0].buffer, req.files['optImg4'][0].originalname, req.files['optImg4'][0].mimetype);
          imagesModified = true;
        }
      if (imagesModified) {
        question.markModified('optionImages');
      }
    }

    question.body = body || ' ';
    question.options = [option1 || ' ', option2 || ' ', option3 || ' ', option4 || ' '];
    question.answer = answer;
    question.questionType = finalQuestionType;
    question.marks = finalMarks;
    const finalSubjectName = getJeeAdvancedSubject(format, questionIndex) || subjectName;
    if (finalSubjectName && format) {
      const subjectAliases = ['Mathematics', 'Maths', 'Math'].includes(finalSubjectName)
        ? ['Mathematics', 'Maths', 'Math']
        : [finalSubjectName];
      let subject = test.targetClass?.subjects?.find(classSubject =>
        subjectAliases.some(alias => (classSubject.name || classSubject.subject || '').trim().toLowerCase() === alias.toLowerCase())
      );
      const subjectRegex = new RegExp('^\\s*(' + subjectAliases.join('|') + ')\\s*$', 'i');
      const organizationId = test.organizationId || req.user.organizationId || null;
      if (!subject) {
        subject = await subjectModel.findOne({
          name: { $regex: subjectRegex },
          ...(organizationId ? { organizationId } : {})
        });
      }
      if (!subject && organizationId) {
        subject = await subjectModel.findOne({ name: { $regex: subjectRegex } });
      }
      if (subject) question.subject = subject._id;
    }
    question.difficulty = difficulty || 'MEDIUM';
    question.isPyq = isPyq === 'true' || isPyq === true;
    question.pyqTag = pyqTag || '';
    if (explanation !== undefined) {
      question.explanation = explanation;
    }

    await question.save();

    if (diffMarks !== 0) {
      test.maxmarks += diffMarks;
    }
    
    
    await test.save();

    res.json({ success: true, message: "Question updated successfully" });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error updating question" });
  }
}

var deleteExamQuestion = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }

  try {
    const { questionId, testId } = req.body;
    
    const question = await questionModel.findById(questionId);
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found" });
    }

    const test = await testModel.findById(testId);
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }

    const fs = require('fs');
    const path = require('path');
    
    // check and delete bodyImage
    if (question.bodyImage) {
      if (question.bodyImage.startsWith('/uploads/')) {
        const filePath = path.join(__dirname, '../public', question.bodyImage);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } else if (question.bodyImage.includes('res.cloudinary.com')) {
        await deleteFile(question.bodyImage);
      }
    }
    
    // check and delete optionImages
    if (question.optionImages && question.optionImages.length > 0) {
      for (const optImg of question.optionImages) {
        if (optImg) {
          if (optImg.startsWith('/uploads/')) {
            const filePath = path.join(__dirname, '../public', optImg);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          } else if (optImg.includes('res.cloudinary.com')) {
            await deleteFile(optImg);
          }
        }
      }
    }
    
    // check and delete explanationImage
    if (question.explanationImage) {
      if (question.explanationImage.startsWith('/uploads/')) {
        const filePath = path.join(__dirname, '../public', question.explanationImage);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } else if (question.explanationImage.includes('res.cloudinary.com')) {
        await deleteFile(question.explanationImage);
      }
    }

    test.maxmarks -= question.marks;
    
    const qIndex = test.questions.indexOf(questionId);
    if (qIndex !== -1) {
      test.questions.splice(qIndex, 1);
    }
    
    await test.save();
    await questionModel.findByIdAndDelete(questionId);

    res.json({ success: true, message: "Question deleted successfully" });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error deleting question" });
  }
}

var uploadPoster = async(req, res, next) => {
  try {
      const testId = req.body.testId;
      
      if (!req.file) {
        return res.json({ success: false, message: 'No file uploaded' });
      }

      const test = await testModel.findById(testId);
      if (test && test.poster) {
        if (test.poster.includes('res.cloudinary.com')) {
          await deleteFile(test.poster);
        } else if (test.poster.startsWith('/uploads/')) {
          const fs = require('fs');
          const path = require('path');
          const filePath = path.join(__dirname, '../public', test.poster);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      }
  
      const posterUrl = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype);
    
    await testModel.updateOne({ _id: testId }, { $set: { poster: posterUrl } });

    res.json({ success: true, message: "Poster uploaded successfully", posterUrl: posterUrl });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error uploading poster" });
  }
}


var editTestTime = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  try {
    const { testid, startTime, endTime, resultTime } = req.body;
    var test = await testModel.findById(testid);
    if (!test) return res.json({ success: false, message: "Test not found" });
    
    // Allow editing only if the test hasn't ended yet
    var now = new Date();
    if(Date.parse(test.endTime) < now.getTime()) {
      return res.json({ success: false, message: "Cannot edit time for a test that has already ended" });
    }

    // Validate resultTime is after endTime if provided
    if (resultTime && new Date(resultTime) <= new Date(endTime)) {
      return res.json({ success: false, message: "Result Time must be after End Time" });
    }
    
    test.startTime = new Date(startTime);
    test.endTime = new Date(endTime);
    if (resultTime) {
      test.resultTime = new Date(resultTime);
    }
    await test.save();
    
    res.json({ success: true, message: "Test time updated successfully" });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error updating test time" });
  }
}


var reassignStudentTest = async (req, res, next) => {
  if(!req.user || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  try {
    const { testid, studentid, newEndTime } = req.body;
    
    // Wipe answersheet
    const answersheetModel = require('../models/answersheet');
    await answersheetModel.deleteOne({ test: testid, student: studentid });
    
    // Update registration with extended time if provided
    if (newEndTime) {
      await testRegistrationModel.findOneAndUpdate(
        { test: testid, user: studentid },
        { $set: { reassignEndTime: new Date(newEndTime) } },
        { upsert: true, new: true }
      );
    }
    
    res.json({ success: true, message: "Test reassigned successfully" });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Error reassigning test" });
  }
}

module.exports = {
  createTest,
  getAllTest,
  testRegistration,
  getAllTestWithStudentRegisterCheck,
  getUpcomingTestforStudent,
  getTestDetailsFromId,
  getTestStatus,
  formatSubjectNames,
  updateStatus,
  getTestQuestionsForTeacher,
  deleteTest,
  assignStudentsToTest,
  getAssignedStudents,
    editTestTime,
    reassignStudentTest,
  addExamQuestion,
  editExamQuestion,
  deleteExamQuestion,
  uploadPoster
}
