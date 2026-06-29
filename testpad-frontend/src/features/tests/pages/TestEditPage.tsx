import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FormProvider, useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Button } from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/Toast";
import { testsService, type BatchOption } from "../services/tests.service";
import { TestBasicInfoStep } from "../components/TestBasicInfoStep";
import { TestSecurityStep } from "../components/TestSecurityStep";
import { testBasicInfoValidationSchema, testSecurityValidationSchema } from "../validation";
import type { ITest, ITestDraft } from "../types";

const emptyDraft: ITestDraft = {
  title: "",
  description: "",
  startDateTime: "",
  endDateTime: "",
  duration: 60,
  shortLink: "",
  visibilityType: "all",
  allowedBatchIds: [],
  sections: [],
  settings: {
    fullscreenOnly: false,
    shuffleOptions: false,
    negativeMarking: false,
    sectionalTimer: false,
    resumeAllowed: true,
    gracePeriodMinutes: 5,
    autoSubmit: false,
    shuffleQuestions: false,
    showMarksInstant: false,
    maxFullscreenViolations: 3,
    maxTabSwitchViolations: 5
  }
};

export const TestEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingBasic, setSavingBasic] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [tab, setTab] = useState<"basic" | "security">("basic");
  const [test, setTest] = useState<ITest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { addToast } = useToast();

  const basicMethods = useForm<ITestDraft>({
    resolver: yupResolver(testBasicInfoValidationSchema) as unknown as Resolver<ITestDraft>,
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: emptyDraft
  });

  const securityMethods = useForm<ITestDraft>({
    resolver: yupResolver(testSecurityValidationSchema) as unknown as Resolver<ITestDraft>,
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: emptyDraft
  });

  useEffect(() => {
    testsService.listBatches().then(setBatches);
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    testsService
      .getTestById(id)
      .then((test) => {
        if (!test) return;
        setTest(test);
        basicMethods.reset({
          ...emptyDraft,
          ...test,
          settings: { ...emptyDraft.settings, ...test.settings }
        });
        securityMethods.reset({
          ...emptyDraft,
          ...test,
          settings: { ...emptyDraft.settings, ...test.settings }
        });
      })
      .catch((err) => {
        setError(err?.message || "Unable to load test details.");
      })
      .finally(() => setLoading(false));
  }, [basicMethods, id, securityMethods]);

  const hasStarted = useMemo(() => {
    if (!test?.startDateTime) return false;
    const start = new Date(test.startDateTime).getTime();
    if (Number.isNaN(start)) return false;
    return start <= Date.now();
  }, [test?.startDateTime]);

  const handleGenerateLink = async () => {
    const link = await testsService.generateShortLink();
    basicMethods.setValue("shortLink", link, { shouldValidate: true });
  };

  const handleSaveBasic = async (data: ITestDraft) => {
    if (!id) return;
    setSavingBasic(true);
    setError(null);
    try {
      await testsService.updateBasicTest(id, data);
      addToast(hasStarted ? "Test schedule updated." : "Test details updated.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to update test.");
      addToast(err?.message || "Unable to update test.", "error");
    } finally {
      setSavingBasic(false);
    }
  };

  const handleSaveSecurity = async (data: ITestDraft) => {
    if (!id) return;
    setSavingSecurity(true);
    setError(null);
    try {
      await testsService.updateTestSecurity(id, data);
      addToast("Security settings updated.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to update test security.");
      addToast(err?.message || "Unable to update test security.", "error");
    } finally {
      setSavingSecurity(false);
    }
  };

  const basicValues = basicMethods.watch();
  const securityValues = securityMethods.watch();
  const totalQuestions = useMemo(() => {
    return securityValues.sections?.reduce((sum, section) => sum + section.questions.length, 0) || 0;
  }, [securityValues.sections]);

  if (!id) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Missing test id.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Edit Test</h1>
            <p className="text-sm text-slate-500">Update basic info, security, and questions.</p>
          </div>
          <div className="text-sm text-slate-600">Total Questions: {totalQuestions}</div>
        </div>
        {hasStarted ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
            This test has already started. Title and link are locked.
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("basic")}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
              tab === "basic"
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 text-slate-600"
            }`}
          >
            Basic Info
          </button>
          <button
            type="button"
            onClick={() => setTab("security")}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
              tab === "security"
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 text-slate-600"
            }`}
          >
            Security
          </button>
          <button
            type="button"
            onClick={() => navigate(`/admin/tests/${id}/sections`)}
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
          >
            Sections & Questions
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      {loading ? (
        <div className="rounded-xl bg-white p-6 text-sm text-slate-500 shadow-md">Loading test...</div>
      ) : tab === "basic" ? (
        <FormProvider {...basicMethods}>
          <form onSubmit={basicMethods.handleSubmit(handleSaveBasic)} className="space-y-6">
            <TestBasicInfoStep
              register={basicMethods.register}
              control={basicMethods.control}
              setValue={basicMethods.setValue}
              errors={basicMethods.formState.errors}
              batches={batches}
              onGenerateLink={handleGenerateLink}
              lockTitle={hasStarted}
              lockStartDate={false}
              lockShortLink={hasStarted}
            />
            <div className="flex items-center justify-between">
              <Button variant="secondary" type="button" onClick={() => navigate("/admin/tests")}> 
                Back
              </Button>
              <Button type="submit" isLoading={savingBasic}>
                Save Basic Info
              </Button>
            </div>
          </form>
        </FormProvider>
      ) : (
        <FormProvider {...securityMethods}>
          <form onSubmit={securityMethods.handleSubmit(handleSaveSecurity)} className="space-y-6">
            <TestSecurityStep register={securityMethods.register} />
            <div className="flex items-center justify-between">
              <Button variant="secondary" type="button" onClick={() => navigate("/admin/tests")}> 
                Back
              </Button>
              <Button type="submit" isLoading={savingSecurity}>
                Save Security
              </Button>
            </div>
          </form>
        </FormProvider>
      )}
    </div>
  );
};
