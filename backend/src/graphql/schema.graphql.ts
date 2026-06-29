export const typeDefs = `
  # ===================
  # SCALAR TYPES
  # ===================
  scalar DateTime
  scalar JSON

  # ===================
  # ENUMS
  # ===================
  enum UserRole {
    ADMIN
    MENTOR
    STUDENT
  }

  enum QuestionDifficulty {
    EASY
    MEDIUM
    HARD
  }

  enum AttemptStatus {
    IN_PROGRESS
    SUBMITTED
    ABANDONED
  }

  enum NotificationType {
    TEST_PUBLISHED
  }

  # ===================
  # TYPES
  # ===================
  type User {
    id: ID!
    email: String!
    rollNumber: String
    firstName: String!
    lastName: String!
    phone: String
    role: UserRole!
    isActive: Boolean!
    profileImage: String
    batchIds: [ID!]
    createdAt: DateTime!
    updatedAt: DateTime!
    lastLogin: DateTime
  }

  type Batch {
    id: ID!
    name: String!
    description: String
    code: String!
    startDate: DateTime!
    endDate: DateTime!
    studentIds: [ID!]!
    mentorId: ID!
    course: String
    capacity: Int
    isActive: Boolean!
    isArchived: Boolean!
    isPublic: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  input BatchInput {
    name: String!
    description: String
    startDate: DateTime!
    endDate: DateTime!
    isActive: Boolean
    code: String
  }

  type Course {
    id: ID!
    title: String!
    description: String
    imageUrl: String
    duration: String
    prerequisites: String
    outcomes: String
    sections: [ID!]
    isLockedSequentially: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type QuestionOption {
    id: ID!
    label: String!
    value: String!
    isCorrect: Boolean!
    explanation: String
  }

  type TestCase {
    input: String!
    expectedOutput: String!
    marks: Int!
    isHidden: Boolean!
  }

  input TestCaseInput {
    input: String!
    expectedOutput: String!
    marks: Int!
    isHidden: Boolean!
  }

  type QuestionStatistics {
    attempts: Int!
    correctAttempts: Int!
    successRate: Float!
  }

  type Question {
    id: ID!
    title: String!
    description: String
    type: String!
    content: String!
    options: [QuestionOption!]!
    correctAnswers: [String!]!
    marks: Int!
    negativeMarks: Int
    difficulty: QuestionDifficulty!
    tags: [String!]!
    course: String
    keywords: [String!]
    imageUrl: String
    supportedLanguages: [String!]
    codeTemplates: JSON
    webCodeTemplate: JSON
    evaluators: JSON
    testCases: [TestCase!]
    isPublic: Boolean!
    version: Int!
    statistics: QuestionStatistics
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Section {
    id: ID!
    title: String!
    description: String
    duration: Int!
    totalMarks: Int!
    order: Int!
    shuffleQuestions: Boolean!
    questionCount: Int!
    poolCount: Int!
    questions: [Question!]!
  }

  type Test {
    id: ID!
    title: String!
    description: String
    shortLink: String!
    startDateTime: DateTime!
    endDateTime: DateTime!
    duration: Int!
    sections: [Section!]!
    totalMarks: Int!
    totalQuestions: Int!
    allowedBatchIds: [ID!]!
    isPublished: Boolean!
    settings: JSON!
    statistics: JSON
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type AttemptAnswer {
    questionId: ID!
    selectedAnswer: String
    markedForReview: Boolean!
    timeSpentSeconds: Int!
    isCorrect: Boolean
    marksObtained: Int
  }

  type Attempt {
    id: ID!
    testId: ID!
    studentId: ID!
    batchId: ID!
    status: AttemptStatus!
    startedAt: DateTime!
    submittedAt: DateTime
    totalDuration: Int!
    answers: [AttemptAnswer!]!
    marksObtained: Int!
    percentage: Float!
    rank: Int
    percentile: Int
    createdAt: DateTime!
  }

  type Report {
    id: ID!
    testId: ID!
    batchId: ID!
    studentId: ID
    totalAttempts: Int!
    submittedAttempts: Int!
    averageScore: Float!
    topicWisePerformance: JSON!
    difficultyWisePerformance: JSON!
    createdAt: DateTime!
  }

  type SectionPerformance {
    sectionId: ID!
    sectionTitle: String!
    totalQuestions: Int!
    attempted: Int!
    correct: Int!
    wrong: Int!
    unattempted: Int!
    scoreObtained: Int!
    totalMarks: Int!
    percentage: Float!
    timeTakenSeconds: Int!
  }

  type QuestionAttemptStat {
    questionId: ID!
    title: String!
    sectionId: ID!
    sectionTitle: String!
    attempts: Int!
    correct: Int!
    wrong: Int!
    unattempted: Int!
  }

  type TestReportSummary {
    testId: ID!
    totalAttempts: Int!
    submittedAttempts: Int!
    totalMarks: Int!
    averageScore: Float!
    highestScore: Int!
    lowestScore: Int!
    averageTimeSeconds: Int!
    sectionPerformance: [SectionPerformance!]!
    questionStats: [QuestionAttemptStat!]!
  }

  type StudentTestReport {
    testId: ID!
    studentId: ID!
    totalMarks: Int!
    scoreObtained: Int!
    percentage: Float!
    timeTakenSeconds: Int!
    correct: Int!
    wrong: Int!
    unattempted: Int!
    sectionPerformance: [SectionPerformance!]!
    questionStats: [QuestionAttemptStat!]!
  }

  type StudentAttemptReport {
    attemptId: ID!
    testId: ID!
    studentId: ID!
    status: AttemptStatus!
    startedAt: DateTime
    submittedAt: DateTime
    totalMarks: Int!
    scoreObtained: Int!
    percentage: Float!
    timeTakenSeconds: Int!
    correct: Int!
    wrong: Int!
    unattempted: Int!
    sectionPerformance: [SectionPerformance!]!
    questionStats: [QuestionAttemptStat!]!
  }

  type StudentTestSummary {
    testId: ID!
    testTitle: String!
    scoreObtained: Int!
    totalMarks: Int!
    percentage: Float!
    submittedAt: DateTime
  }

  type StudentDashboard {
    studentId: ID!
    totalAttempts: Int!
    submittedAttempts: Int!
    averageScore: Float!
    latestAttemptAt: DateTime
    tests: [StudentTestSummary!]!
  }

  type Notification {
    id: ID!
    userId: ID!
    type: NotificationType!
    title: String!
    message: String!
    data: JSON
    isRead: Boolean!
    createdAt: DateTime!
  }

  type AdminDashboardSummary {
    totalUsers: Int!
    totalStudents: Int!
    totalMentors: Int!
    totalTests: Int!
    activeTests: Int!
    upcomingTests: Int!
  }

  type AdminDashboardTest {
    id: ID!
    title: String!
    startTime: DateTime!
    endTime: DateTime!
    totalAttempts: Int!
  }

  type AdminDashboardUpcomingTest {
    id: ID!
    title: String!
    startTime: DateTime!
    assignedStudentsCount: Int!
  }

  type AdminDashboardActivity {
    type: String!
    description: String!
    timestamp: DateTime!
  }

  type MonthlyCountStat {
    month: String!
    count: Int!
  }

  type MonthlyAverageStat {
    month: String!
    value: Float!
  }

  type AdminDashboardMonthlyStats {
    testsPerMonth: [MonthlyCountStat!]!
    attemptsTrend: [MonthlyCountStat!]!
    averageScoreTrend: [MonthlyAverageStat!]!
  }

  type AdminDashboard {
    summary: AdminDashboardSummary!
    activeTests: [AdminDashboardTest!]!
    upcomingTests: [AdminDashboardUpcomingTest!]!
    recentActivities: [AdminDashboardActivity!]!
    monthlyStats: AdminDashboardMonthlyStats!
  }
  
  type LiveTestStats {
    totalAssigned: Int!
    activeNow: Int!
    completed: Int!
    suspicious: Int!
    avgTimeSeconds: Int!
  }
  
  type LiveStudentStatus {
    attemptId: ID!
    studentId: ID!
    name: String!
    rollNumber: String
    status: AttemptStatus!
    currentSection: String
    currentQuestion: String
    timeSpentSeconds: Int!
    attempted: Int!
    fullscreenStatus: String!
    tabSwitchCount: Int!
    lastActivity: DateTime
    isSuspicious: Boolean!
  }
  
  type LiveSuspiciousEntry {
    studentId: ID!
    name: String!
    reason: String!
    lastActivity: DateTime
  }
  
  type LiveTestMonitor {
    stats: LiveTestStats!
    students: [LiveStudentStatus!]!
    suspiciousStudents: [LiveSuspiciousEntry!]!
  }

  type TestAttemptSummary {
    attemptId: ID!
    studentId: ID!
    studentName: String!
    studentEmail: String!
    status: AttemptStatus!
    scoreObtained: Int!
    totalMarks: Int!
    percentage: Float!
    timeTakenSeconds: Int!
    startedAt: DateTime
    submittedAt: DateTime
  }

  type AuthPayload {
    user: User!
    accessToken: String!
    refreshToken: String!
  }

  # ===================
  # QUERY
  # ===================
  type Query {
    # Auth
    me: User

    # Users
    user(id: ID!): User
    users(page: Int, limit: Int, role: UserRole): [User!]!
    searchUsers(query: String!, role: UserRole): [User!]!

    # Batches
    batch(id: ID!): Batch
    batches(page: Int, limit: Int): [Batch!]!
    myBatches: [Batch!]!

    # Courses
    course(id: ID!): Course
    courses(page: Int, limit: Int): [Course!]!

    # Questions
    question(id: ID!): Question
    questions(page: Int, limit: Int, difficulty: QuestionDifficulty, tags: [String!]): [Question!]!
    searchQuestions(query: String!): [Question!]!

    # Tests
    test(id: ID!): Test
    tests(page: Int, limit: Int): [Test!]!
    testByShortLink(shortLink: String!): Test

    # Attempts
    attempt(id: ID!): Attempt
    studentAttempts(testId: ID!): [Attempt!]!
    myAttempts(page: Int, limit: Int): [Attempt!]!

    # Reports
    testReport(testId: ID!, batchId: ID!): Report
    batchReport(batchId: ID!): Report
    getTestReport(testId: ID!): TestReportSummary!
    getStudentTestReport(testId: ID!, studentId: ID!): StudentTestReport!
    getStudentAttemptReports(testId: ID!, studentId: ID!): [StudentAttemptReport!]!
    getStudentDashboard(studentId: ID!): StudentDashboard!
    getTestAttempts(testId: ID!): [TestAttemptSummary!]!
    getAdminDashboard: AdminDashboard!
    myNotifications(limit: Int, unreadOnly: Boolean): [Notification!]!
    getLiveTestMonitor(testId: ID!): LiveTestMonitor!
  }

  # ===================
  # MUTATION
  # ===================
  type Mutation {
    # Auth
    login(email: String!, password: String!): AuthPayload!
    refreshToken(refreshToken: String!): AuthPayload!
    logout: Boolean!

    # Users
    createUser(
      email: String!
      rollNumber: String
      firstName: String!
      lastName: String!
      role: UserRole!
      phone: String
    ): User!
    updateUser(id: ID!, firstName: String, lastName: String, phone: String, rollNumber: String): User!
    updateUserRole(id: ID!, role: UserRole!): User!
    deleteUser(id: ID!): Boolean!
    changePassword(oldPassword: String!, newPassword: String!): Boolean!
    resetPassword(email: String!): Boolean!
    resetUserPassword(id: ID!, newPassword: String!): Boolean!
    resetAllPasswords(newPassword: String!): Int!

    markNotificationRead(id: ID!): Notification!
    markAllNotificationsRead: Int!

    # Batches
    createBatch(
      name: String!
      description: String
      code: String!
      startDate: DateTime!
      endDate: DateTime!
      course: String
      capacity: Int
      isActive: Boolean
    ): Batch!
    updateBatch(id: ID!, name: String, description: String, startDate: DateTime, endDate: DateTime, isActive: Boolean): Batch!
    deleteBatch(id: ID!): Boolean!
    assignStudentToBatch(batchId: ID!, studentIds: [ID!]!): Boolean!
    removeStudentFromBatch(batchId: ID!, studentIds: [ID!]!): Boolean!
    assignStudentsToBatch(batchId: ID!, studentIds: [ID!]!): Boolean!
    disableBatch(id: ID!, isActive: Boolean!): Batch!
    bulkCreateBatch(batches: [BatchInput!]!): [Batch!]!

    # Questions
    createQuestion(
      title: String!
      content: String!
      type: String
      difficulty: QuestionDifficulty!
      marks: Int!
      options: JSON!
      correctAnswers: [String!]
      tags: [String!]
      course: String
      isPublic: Boolean
      keywords: [String!]
      imageUrl: String
      supportedLanguages: [String!]
      codeTemplates: JSON
      webCodeTemplate: JSON
      evaluators: JSON
      testCases: [TestCaseInput!]
    ): Question!
    updateQuestion(
      id: ID!
      title: String
      content: String
      type: String
      marks: Int
      difficulty: QuestionDifficulty
      options: JSON
      correctAnswers: [String!]
      tags: [String!]
      course: String
      isPublic: Boolean
      keywords: [String!]
      imageUrl: String
      supportedLanguages: [String!]
      codeTemplates: JSON
      webCodeTemplate: JSON
      evaluators: JSON
      testCases: [TestCaseInput!]
    ): Question!
    deleteQuestion(id: ID!): Boolean!
    cloneQuestion(id: ID!): Question!
    bulkImportQuestions(questions: [JSON!]!): Boolean!

    # Tests
    createTest(
      title: String!
      description: String
      startDateTime: DateTime!
      endDateTime: DateTime!
      duration: Int!
      shortLink: String
    ): Test!
    updateTest(
      id: ID!
      title: String
      description: String
      startDateTime: DateTime
      endDateTime: DateTime
      duration: Int
    ): Test!
    updateTestSecurity(
      id: ID!
      allowedBatchIds: [ID!]
      settings: JSON
    ): Test!
    deleteTest(id: ID!): Boolean!
    publishTest(id: ID!): Boolean!
    addSectionToTest(testId: ID!, section: JSON!): Test!
    addQuestionToSection(testId: ID!, sectionId: ID!, questionId: ID!): Test!
    updateTestSection(testId: ID!, sectionId: ID!, section: JSON!): Test!
    deleteTestSection(testId: ID!, sectionId: ID!): Test!
    cloneTest(id: ID!): Test!

    # Attempts
    startAttempt(testId: ID!): Attempt!
    submitAttempt(id: ID!): Attempt!
    saveAnswer(attemptId: ID!, questionId: ID!, answer: String!): Boolean!
    markForReview(attemptId: ID!, questionId: ID!): Boolean!
    grantStudentReattempt(testId: ID!, studentId: ID!): Boolean!
    grantStudentExtraTime(testId: ID!, studentId: ID!, extraMinutes: Int!): Boolean!
  }

  # ===================
  # SUBSCRIPTION
  # ===================
  type Subscription {
    testProgress(attemptId: ID!): Attempt!
    testAttemptUpdate(testId: ID!): Attempt!
  }
`;
