const answersheetModel = require("../models/answersheet");
const testModel = require("../models/test");
const subjectModel = require("../models/subject");
const testRegistrationModel = require("../models/testRegistration");
const classModel = require("../models/class");
const userModel = require("../models/user");
const testService = require("./test");

const getAllCompletedTest = async (req,res,next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    return res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  } 

  try {
    const [completedSheets, regList, studentClasses] = await Promise.all([
      answersheetModel.find({ student: creator._id, completed: true }, { test: 1 }),
      testRegistrationModel.find({ user: creator._id }, { test: 1 }),
      classModel.find({ students: creator._id }, { _id: 1 })
    ]);

    const completedTestIds = completedSheets.map(x => x.test);
    const completedTestIdSet = new Set(completedTestIds.map(id => id.toString()));
    const regTestIds = regList.map(r => r.test);
    const regTestIdSet = new Set(regTestIds.map(id => id.toString()));
    const classIds = studentClasses.map(c => c._id);
    const classIdSet = new Set(classIds.map(id => id.toString()));

    const orgFilter = creator.organizationId ? { organizationId: creator.organizationId } : {};
    const candidateTests = await testModel.find({
      ...orgFilter,
      $or: [
        { _id: { $in: completedTestIds } },
        {
          endTime: { $lt: new Date() },
          $or: [
            { _id: { $in: regTestIds } },
            { targetClass: { $in: classIds } },
            { targetClass: null }
          ]
        }
      ]
    }).sort({ resultTime: -1 });

    const candidateIds = candidateTests.map(t => t._id);
    const testsWithAnyRegistrations = candidateIds.length > 0
      ? await testRegistrationModel.distinct('test', { test: { $in: candidateIds } })
      : [];
    const testsWithAnyRegSet = new Set(testsWithAnyRegistrations.map(id => id.toString()));

    const completedtestlist = [];
    for (const t of candidateTests) {
      var correctStatus = testService.getTestStatus(t);
      if (correctStatus !== t.status) {
        testService.updateStatus(t, correctStatus);
        t.status = correctStatus;
      }

      const tid = t._id.toString();
      const participated = completedTestIdSet.has(tid);

      if (!participated) {
        if (t.status === 'CANCELLED') continue;
        // Enforce strict assignment visibility for missed tests
        if (testsWithAnyRegSet.has(tid)) {
          if (!regTestIdSet.has(tid)) continue;
        } else if (t.targetClass) {
          if (!classIdSet.has(t.targetClass.toString())) continue;
        }
      }

      completedtestlist.push({
        _id: t._id,
        title: t.title,
        status: t.status,
        maxmarks: t.maxmarks,
        subjects: t.subjects,
        resultTime: t.resultTime,
        participated: participated
      });
    }

    res.json({
      success : true,
      completedtestlist : completedtestlist
    });
  } catch (err) {
    console.log(err);
    res.json({
      success : false,
      message : 'Internal server error'
    });
  }
}

const getResultMainDetailsByTestId = async (req, res, next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'STUDENT') {
    return res.status(401).json({
      success : false,
      message : "Permissions not granted!"
    })
  }

  req.check('testid','Test id not found').notEmpty();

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

  try {
    const test = await testModel.findById(req.body.testid).populate('targetClass');
    if (!test) {
      return res.json({ success: false, message: 'Test not found' });
    }

    if (test.organizationId && creator.organizationId && test.organizationId.toString() !== creator.organizationId.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    var correctStatus = testService.getTestStatus(test);
    if(correctStatus !== test.status) {
      testService.updateStatus(test, correctStatus);
      test.status = correctStatus;
    }

    const [answersheets, reg] = await Promise.all([
      answersheetModel.find({student:creator._id, test:req.body.testid, completed:true}),
      testRegistrationModel.findOne({ test: test._id, user: creator._id })
    ]);

    const participated = !!(answersheets && answersheets[0]);
    if (!participated) {
      const hasAnyAssignments = await testRegistrationModel.exists({ test: test._id });
      if (hasAnyAssignments) {
        if (!reg) {
          return res.json({ success: false, message: 'You are not assigned to this test' });
        }
      } else if (test.targetClass) {
        const isEnrolled = test.targetClass.students && test.targetClass.students.some(s => s.toString() === creator._id.toString());
        if (!isEnrolled) {
          return res.json({ success: false, message: 'You are not enrolled in the class for this test' });
        }
      }

      if (test.status !== 'RESULT_DECLARED') {
        return res.json({
          success: false,
          message: 'Question paper and answer key PDF will be available after the result is declared.'
        });
      }
    }

    // Check if this student was reassigned — if so, result is available immediately after completion
    const isReassigned = !!(reg && reg.reassignEndTime && participated);
    const effectiveResultDeclared = (test.status === 'RESULT_DECLARED') || isReassigned;

    let subjectIds = [...(test.subjects || [])];
    if (test.targetSubject) subjectIds.push(test.targetSubject);
    const subjects = await subjectModel.find({_id:{$in:subjectIds}},{name:1});
    const subs = testService.formatSubjectNames(subjects, test.targetClass).join(', ');

    let studentRank = null;
    let leaderboard = [];
    let avgTimePerQuestion = [];

    // Build leaderboard and compute avg time when result is declared globally OR student is reassigned
    if (effectiveResultDeclared) {
      const allAnswersheets = await answersheetModel.find({ test: test._id, completed: true }).populate('student', 'username email');
      allAnswersheets.sort((a, b) => b.score - a.score);

      // Top 3 leaderboard only
      const top3 = allAnswersheets.slice(0, 3);
      leaderboard = top3.map((sheet, index) => {
        if (participated && sheet.student && sheet.student._id.toString() === creator._id.toString()) {
          studentRank = index + 1;
        }
        return {
          rank: index + 1,
          studentName: sheet.student ? sheet.student.username : 'Student',
          score: sheet.score,
          isCurrentUser: !!(sheet.student && sheet.student._id.toString() === creator._id.toString())
        };
      });

      // If current student participated and is not in top 3, still find their rank
      if (participated && studentRank === null) {
        allAnswersheets.forEach((sheet, index) => {
          if (sheet.student && sheet.student._id.toString() === creator._id.toString()) {
            studentRank = index + 1;
          }
        });
      }

      // Auto-calculate per-question difficulty from average time spent by all students
      const numQuestions = test.questions ? test.questions.length : 0;
      if (numQuestions > 0 && allAnswersheets.length > 0) {
        for (let qi = 0; qi < numQuestions; qi++) {
          let totalTime = 0, count = 0;
          for (const sheet of allAnswersheets) {
            if (sheet.timeSpent && sheet.timeSpent[qi] != null) {
              totalTime += sheet.timeSpent[qi];
              count++;
            }
          }
          const avg = count > 0 ? totalTime / count : 0;
          // Difficulty: EASY < 45s, MEDIUM 45-120s, HARD > 120s
          let difficulty = 'EASY';
          if (avg > 120) difficulty = 'HARD';
          else if (avg > 45) difficulty = 'MEDIUM';
          avgTimePerQuestion.push({ questionIndex: qi, avgTime: Math.round(avg), difficulty });
        }
      }
    }

    const emptyAnswers = new Array((test.questions || []).length).fill(null);

    res.json({
      success: true,
      result: {
        title: test.title,
        status: effectiveResultDeclared ? 'RESULT_DECLARED' : test.status,
        resultTime: test.resultTime,
        participated: participated,
        maxmarks: test.maxmarks,
        subjects: subs,
        score: participated ? answersheets[0].score : null,
        questions: test.questions,
        answers: participated ? answersheets[0].answers : emptyAnswers,
        timeSpent: participated ? answersheets[0].timeSpent : [],
        revisitCounts: participated ? answersheets[0].revisitCounts : [],
        rank: studentRank,
        leaderboard: leaderboard,
        avgTimePerQuestion: avgTimePerQuestion,
        className: test.targetClass ? test.targetClass.name : '',
        examType: test.targetClass ? test.targetClass.examType : ''
      }
    });
  } catch(err) {
    console.log(err);
    res.json({ success: false, message: 'Internal server error' });
  }

}

const getTestResultsForTeacher = async (req, res, next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  
  const testid = req.body.testid || req.body.testId;
  try {
    const answersheets = await answersheetModel.find({ test: testid, completed: true }).populate('student', 'username email');
    const test = await testModel.findById(testid).populate('targetClass');
    
    // Sort answersheets by score descending
    answersheets.sort((a, b) => (b.score || 0) - (a.score || 0));
    
    let rankedResults = answersheets.map((sheet, index) => ({
      _id: sheet._id,
      studentName: sheet.student ? sheet.student.username : 'Unknown',
      studentEmail: sheet.student ? sheet.student.email : '',
      score: sheet.score || 0,
      rank: index + 1
    }));
    
    res.json({ 
      success: true, 
      results: rankedResults, 
      testTitle: test ? test.title : '', 
      targetClass: (test && test.targetClass) ? test.targetClass.name : 'All Classes' 
    });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
}
const questionModel = require("../models/question");

const getStudentResultDetailsForTeacher = async (req, res, next) => {
  var creator = req.user || null;
  if(creator == null || req.user.usertype != 'TEACHER') {
    return res.status(401).json({ success: false, message: "Permissions not granted!" });
  }
  
  const answersheetId = req.body.answersheetId;
  try {
    const answersheet = await answersheetModel.findById(answersheetId).populate('student', 'username email');
    if (!answersheet) {
      return res.status(404).json({ success: false, message: "Answersheet not found" });
    }
    
    const test = await testModel.findById(answersheet.test);
    if (!test) {
      return res.status(404).json({ success: false, message: "Test not found" });
    }
    
    // Fetch the actual questions to get their text, options, correct answers
    const questions = await questionModel.find({ _id: { $in: test.questions } });
    
    // Create an ordered array of questions matching the test's question array order
    const orderedQuestions = test.questions.map(qId => 
      questions.find(q => q._id.toString() === qId.toString())
    );

    res.json({
      success: true,
      result: {
        studentName: answersheet.student.username,
        studentEmail: answersheet.student.email,
        score: answersheet.score,
        testTitle: test.title,
        questions: orderedQuestions, // Detailed question objects
        answers: answersheet.answers, // Array of strings (Student's answers)
        timeSpent: answersheet.timeSpent,
        revisitCounts: answersheet.revisitCounts
      }
    });
  } catch(err) {
    console.log(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

module.exports = {
  getAllCompletedTest,
  getResultMainDetailsByTestId,
  getTestResultsForTeacher,
  getStudentResultDetailsForTeacher
}