import { gql } from "@apollo/client";
import { apolloClient } from "../../../app/apollo";
import { store } from "../../../app/store";
import { appConfig } from "../../../config/app.config";
import type {
  IAdminDashboard,
  ILiveTestMonitor,
  IStudentAttemptReport,
  IStudentDashboard,
  IStudentTestReport,
  ITestAttemptSummary,
  ITestReportSummary
} from "../types";

export const GET_TEST_REPORT = gql`
  query GetTestReport($testId: ID!) {
    getTestReport(testId: $testId) {
      testId
      totalAttempts
      submittedAttempts
      totalMarks
      averageScore
      highestScore
      lowestScore
      averageTimeSeconds
      sectionPerformance {
        sectionId
        sectionTitle
        totalQuestions
        attempted
        correct
        wrong
        unattempted
        scoreObtained
        totalMarks
        percentage
        timeTakenSeconds
      }
      questionStats {
        questionId
        title
        sectionId
        sectionTitle
        attempts
        correct
        wrong
        unattempted
      }
    }
  }
`;

export const GET_STUDENT_TEST_REPORT = gql`
  query GetStudentTestReport($testId: ID!, $studentId: ID!) {
    getStudentTestReport(testId: $testId, studentId: $studentId) {
      testId
      studentId
      totalMarks
      scoreObtained
      percentage
      timeTakenSeconds
      correct
      wrong
      unattempted
      sectionPerformance {
        sectionId
        sectionTitle
        totalQuestions
        attempted
        correct
        wrong
        unattempted
        scoreObtained
        totalMarks
        percentage
        timeTakenSeconds
      }
      questionStats {
        questionId
        title
        sectionId
        sectionTitle
        attempts
        correct
        wrong
        unattempted
      }
    }
  }
`;

export const GET_STUDENT_ATTEMPT_REPORTS = gql`
  query GetStudentAttemptReports($testId: ID!, $studentId: ID!) {
    getStudentAttemptReports(testId: $testId, studentId: $studentId) {
      attemptId
      testId
      studentId
      status
      startedAt
      submittedAt
      totalMarks
      scoreObtained
      percentage
      timeTakenSeconds
      correct
      wrong
      unattempted
      sectionPerformance {
        sectionId
        sectionTitle
        totalQuestions
        attempted
        correct
        wrong
        unattempted
        scoreObtained
        totalMarks
        percentage
        timeTakenSeconds
      }
      questionStats {
        questionId
        title
        sectionId
        sectionTitle
        attempts
        correct
        wrong
        unattempted
      }
    }
  }
`;

export const GET_STUDENT_DASHBOARD = gql`
  query GetStudentDashboard($studentId: ID!) {
    getStudentDashboard(studentId: $studentId) {
      studentId
      totalAttempts
      submittedAttempts
      averageScore
      latestAttemptAt
      tests {
        testId
        testTitle
        scoreObtained
        totalMarks
        percentage
        submittedAt
      }
    }
  }
`;

export const GET_TEST_ATTEMPTS = gql`
  query GetTestAttempts($testId: ID!) {
    getTestAttempts(testId: $testId) {
      attemptId
      studentId
      studentName
      studentEmail
      status
      scoreObtained
      totalMarks
      percentage
      timeTakenSeconds
      startedAt
      submittedAt
    }
  }
`;

export const GET_ADMIN_DASHBOARD = gql`
  query GetAdminDashboard {
    getAdminDashboard {
      summary {
        totalUsers
        totalStudents
        totalMentors
        totalTests
        activeTests
        upcomingTests
      }
      activeTests {
        id
        title
        startTime
        endTime
        totalAttempts
      }
      upcomingTests {
        id
        title
        startTime
        assignedStudentsCount
      }
      recentActivities {
        type
        description
        timestamp
      }
      monthlyStats {
        testsPerMonth {
          month
          count
        }
        attemptsTrend {
          month
          count
        }
        averageScoreTrend {
          month
          value
        }
      }
    }
  }
`;

export const GET_LIVE_TEST_MONITOR = gql`
  query GetLiveTestMonitor($testId: ID!) {
    getLiveTestMonitor(testId: $testId) {
      stats {
        totalAssigned
        activeNow
        completed
        suspicious
        avgTimeSeconds
      }
      students {
        attemptId
        studentId
        name
        rollNumber
        status
        currentSection
        currentQuestion
        timeSpentSeconds
        attempted
        fullscreenStatus
        tabSwitchCount
        lastActivity
        isSuspicious
      }
      suspiciousStudents {
        studentId
        name
        reason
        lastActivity
      }
    }
  }
`;

export const reportsService = {
  async getTestReport(testId: string): Promise<ITestReportSummary> {
    const { data } = await apolloClient.query({
      query: GET_TEST_REPORT,
      variables: { testId },
      fetchPolicy: "network-only"
    });
    return data.getTestReport as ITestReportSummary;
  },

  async getStudentTestReport(testId: string, studentId: string): Promise<IStudentTestReport> {
    const { data } = await apolloClient.query({
      query: GET_STUDENT_TEST_REPORT,
      variables: { testId, studentId },
      fetchPolicy: "network-only"
    });
    return data.getStudentTestReport as IStudentTestReport;
  },

  async getStudentAttemptReports(testId: string, studentId: string): Promise<IStudentAttemptReport[]> {
    const { data } = await apolloClient.query({
      query: GET_STUDENT_ATTEMPT_REPORTS,
      variables: { testId, studentId },
      fetchPolicy: "network-only"
    });
    return data.getStudentAttemptReports as IStudentAttemptReport[];
  },

  async getStudentDashboard(studentId: string): Promise<IStudentDashboard> {
    const { data } = await apolloClient.query({
      query: GET_STUDENT_DASHBOARD,
      variables: { studentId },
      fetchPolicy: "network-only"
    });
    return data.getStudentDashboard as IStudentDashboard;
  },

  async getTestAttempts(testId: string): Promise<ITestAttemptSummary[]> {
    const { data } = await apolloClient.query({
      query: GET_TEST_ATTEMPTS,
      variables: { testId },
      fetchPolicy: "network-only"
    });
    return data.getTestAttempts as ITestAttemptSummary[];
  },

  async getAdminDashboard(): Promise<IAdminDashboard> {
    const { data } = await apolloClient.query({
      query: GET_ADMIN_DASHBOARD,
      fetchPolicy: "network-only"
    });
    return data.getAdminDashboard as IAdminDashboard;
  },

  async getLiveTestMonitor(testId: string): Promise<ILiveTestMonitor> {
    const { data } = await apolloClient.query({
      query: GET_LIVE_TEST_MONITOR,
      variables: { testId },
      fetchPolicy: "network-only"
    });
    return data.getLiveTestMonitor as ILiveTestMonitor;
  },

  async exportTestReport(testId: string): Promise<void> {
    const { token } = store.getState().auth;
    const response = await fetch(`${appConfig.apiBaseUrl}/reports/test/${testId}/export`, {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });

    if (!response.ok) {
      throw new Error("Unable to export report");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `test-report-${testId}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async grantStudentReattempt(testId: string, studentId: string): Promise<void> {
    await apolloClient.mutate({
      mutation: gql`
        mutation GrantStudentReattempt($testId: ID!, $studentId: ID!) {
          grantStudentReattempt(testId: $testId, studentId: $studentId)
        }
      `,
      variables: { testId, studentId }
    });
  },

  async grantStudentExtraTime(testId: string, studentId: string, extraMinutes: number): Promise<void> {
    await apolloClient.mutate({
      mutation: gql`
        mutation GrantStudentExtraTime($testId: ID!, $studentId: ID!, $extraMinutes: Int!) {
          grantStudentExtraTime(testId: $testId, studentId: $studentId, extraMinutes: $extraMinutes)
        }
      `,
      variables: { testId, studentId, extraMinutes }
    });
  }
};
