import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';

export type SupportedExecutionLanguage = 'javascript' | 'python' | 'c' | 'cpp' | 'java' | 'csharp';

export interface ExecutionTestCase {
  input: string;
  expectedOutput: string;
  marks: number;
  isHidden: boolean;
}

export interface TestCaseExecutionResult {
  index: number;
  passed: boolean;
  isHidden: boolean;
  marksAwarded: number;
  maxMarks: number;
  executionTime: number;
  actualOutput?: string;
  expectedOutput?: string;
  error?: string;
}

export interface CodeExecutionSummary {
  language: SupportedExecutionLanguage;
  totalTestCases: number;
  passedTestCases: number;
  marksObtained: number;
  totalMarks: number;
  executionTime: number;
  results: TestCaseExecutionResult[];
  stderr?: string;
}

interface PreparedRuntime {
  command: string;
  args: string[];
}

interface ProcessExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  executionTime: number;
  timedOut: boolean;
}

const DEFAULT_TIMEOUT_MS = 5000;

const normalizeOutput = (value: string): string => value.replace(/\r\n/g, '\n').trim();

const getRuntimeSource = (language: SupportedExecutionLanguage) => {
  switch (language) {
    case 'javascript':
      return { fileName: 'main.js' };
    case 'python':
      return { fileName: 'main.py' };
    case 'c':
      return { fileName: 'main.c' };
    case 'cpp':
      return { fileName: 'main.cpp' };
    case 'java':
      return { fileName: 'Main.java' };
    case 'csharp':
      return { fileName: 'Program.cs' };
    default:
      return null;
  }
};

const executeProcess = async (
  command: string,
  args: string[],
  input: string,
  timeoutMs: number
): Promise<ProcessExecutionResult> => {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'pipe',
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;

    const finish = (result: ProcessExecutionResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill();
      finish({
        stdout,
        stderr: stderr || `Execution timed out after ${timeoutMs}ms`,
        exitCode: null,
        executionTime: Date.now() - startedAt,
        timedOut: true,
      });
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (error: NodeJS.ErrnoException) => {
      clearTimeout(timeout);
      if (settled) return;
      if (error.code === 'ENOENT') {
        finish({
          stdout,
          stderr: `Required runtime not found: ${command}`,
          exitCode: null,
          executionTime: Date.now() - startedAt,
          timedOut: false,
        });
        return;
      }
      reject(error);
    });

    child.on('close', (exitCode) => {
      clearTimeout(timeout);
      finish({
        stdout,
        stderr,
        exitCode,
        executionTime: Date.now() - startedAt,
        timedOut,
      });
    });

    if (input) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
};

const prepareRuntime = async (
  language: SupportedExecutionLanguage,
  jobDir: string,
  sourceFilePath: string
): Promise<{ runtime: PreparedRuntime; compileError?: string }> => {
  const binaryPath = path.join(jobDir, process.platform === 'win32' ? 'program.exe' : 'program');

  switch (language) {
    case 'javascript':
      return { runtime: { command: 'node', args: [sourceFilePath] } };
    case 'python':
      return { runtime: { command: 'python', args: [sourceFilePath] } };
    case 'c': {
      const compileResult = await executeProcess('gcc', [sourceFilePath, '-o', binaryPath], '', DEFAULT_TIMEOUT_MS);
      if (compileResult.exitCode !== 0 || compileResult.stderr) {
        return { runtime: { command: binaryPath, args: [] }, compileError: compileResult.stderr || 'C compilation failed' };
      }
      return { runtime: { command: binaryPath, args: [] } };
    }
    case 'cpp': {
      const compileResult = await executeProcess('g++', [sourceFilePath, '-o', binaryPath], '', DEFAULT_TIMEOUT_MS);
      if (compileResult.exitCode !== 0 || compileResult.stderr) {
        return { runtime: { command: binaryPath, args: [] }, compileError: compileResult.stderr || 'C++ compilation failed' };
      }
      return { runtime: { command: binaryPath, args: [] } };
    }
    case 'java': {
      const compileResult = await executeProcess('javac', [sourceFilePath], '', DEFAULT_TIMEOUT_MS);
      if (compileResult.exitCode !== 0 || compileResult.stderr) {
        return { runtime: { command: 'java', args: ['-cp', jobDir, 'Main'] }, compileError: compileResult.stderr || 'Java compilation failed' };
      }
      return { runtime: { command: 'java', args: ['-cp', jobDir, 'Main'] } };
    }
    case 'csharp': {
      const compileResult = await executeProcess('csc', ['/nologo', `/out:${binaryPath}`, sourceFilePath], '', DEFAULT_TIMEOUT_MS);
      if (compileResult.exitCode !== 0 || compileResult.stderr) {
        return { runtime: { command: binaryPath, args: [] }, compileError: compileResult.stderr || 'C# compilation failed' };
      }
      return { runtime: { command: binaryPath, args: [] } };
    }
    default:
      return { runtime: { command: '', args: [] }, compileError: `Unsupported language: ${language}` };
  }
};

export class CodeExecutionService {
  async runAgainstTestCases(input: {
    code: string;
    language: SupportedExecutionLanguage;
    testCases: ExecutionTestCase[];
    timeoutMs?: number;
  }): Promise<CodeExecutionSummary> {
    const { code, language, testCases, timeoutMs = DEFAULT_TIMEOUT_MS } = input;
    const runtimeSource = getRuntimeSource(language);

    if (!runtimeSource) {
      throw new Error(`Unsupported language: ${language}`);
    }

    if (!Array.isArray(testCases) || testCases.length === 0) {
      throw new Error('No test cases configured for this coding question');
    }

    const jobDir = await fs.mkdtemp(path.join(os.tmpdir(), 'recnet-code-run-'));
    const sourceFilePath = path.join(jobDir, runtimeSource.fileName);

    try {
      await fs.writeFile(sourceFilePath, code, 'utf8');

      const { runtime, compileError } = await prepareRuntime(language, jobDir, sourceFilePath);
      const totalMarks = testCases.reduce((sum, testCase) => sum + Number(testCase.marks || 0), 0);

      if (compileError) {
        return {
          language,
          totalTestCases: testCases.length,
          passedTestCases: 0,
          marksObtained: 0,
          totalMarks,
          executionTime: 0,
          stderr: compileError.trim(),
          results: testCases.map((testCase, index) => ({
            index: index + 1,
            passed: false,
            isHidden: Boolean(testCase.isHidden),
            marksAwarded: 0,
            maxMarks: Number(testCase.marks || 0),
            executionTime: 0,
            expectedOutput: testCase.isHidden ? undefined : testCase.expectedOutput,
            error: compileError.trim(),
          })),
        };
      }

      let passedTestCases = 0;
      let marksObtained = 0;
      let totalExecutionTime = 0;
      let aggregatedStderr = '';

      const results: TestCaseExecutionResult[] = [];

      for (const [index, testCase] of testCases.entries()) {
        const execution = await executeProcess(runtime.command, runtime.args, testCase.input ?? '', timeoutMs);
        totalExecutionTime += execution.executionTime;

        const normalizedActual = normalizeOutput(execution.stdout);
        const normalizedExpected = normalizeOutput(testCase.expectedOutput ?? '');
        const executionError = execution.stderr.trim();
        const passed = !executionError && !execution.timedOut && execution.exitCode === 0 && normalizedActual === normalizedExpected;

        if (passed) {
          passedTestCases += 1;
          marksObtained += Number(testCase.marks || 0);
        } else if (executionError) {
          aggregatedStderr = aggregatedStderr ? `${aggregatedStderr}\n\n${executionError}` : executionError;
        }

        results.push({
          index: index + 1,
          passed,
          isHidden: Boolean(testCase.isHidden),
          marksAwarded: passed ? Number(testCase.marks || 0) : 0,
          maxMarks: Number(testCase.marks || 0),
          executionTime: execution.executionTime,
          actualOutput: normalizeOutput(execution.stdout),
          expectedOutput: testCase.isHidden ? undefined : normalizeOutput(testCase.expectedOutput ?? ''),
          error: executionError || undefined,
        });
      }

      return {
        language,
        totalTestCases: testCases.length,
        passedTestCases,
        marksObtained,
        totalMarks,
        executionTime: totalExecutionTime,
        results,
        stderr: aggregatedStderr || undefined,
      };
    } finally {
      await fs.rm(jobDir, { recursive: true, force: true });
    }
  }
}

export const codeExecutionService = new CodeExecutionService();