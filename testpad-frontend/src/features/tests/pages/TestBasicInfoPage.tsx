import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FormProvider, useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Button } from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/Toast";
import { testsService, type BatchOption } from "../services/tests.service";
import { TestBasicInfoStep } from "../components/TestBasicInfoStep";
import { testBasicInfoValidationSchema } from "../validation";
import type { ITestDraft } from "../types";

const defaultDraft: ITestDraft = {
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

export const TestBasicInfoPage = () => {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();

  const methods = useForm<ITestDraft>({
    resolver: yupResolver(testBasicInfoValidationSchema) as unknown as Resolver<ITestDraft>,
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: defaultDraft
  });

  const { register, control, formState, handleSubmit } = methods;

  useEffect(() => {
    testsService.listBatches().then(setBatches);
  }, []);

  const handleGenerateLink = async () => {
    const link = await testsService.generateShortLink();
    methods.setValue("shortLink", link, { shouldValidate: true });
  };

  const handleSave = async (data: ITestDraft) => {
    setSaving(true);
    try {
      const created = await testsService.createBasicTest(data);
      addToast("Test created successfully.", "success");
      try {
        sessionStorage.setItem(
          `test-basic-${created.id}`,
          JSON.stringify({
            visibilityType: data.visibilityType,
            allowedBatchIds: data.allowedBatchIds
          })
        );
      } catch {
        // ignore storage errors
      }
      navigate(`/admin/tests/${created.id}/edit`);
    } catch (err: any) {
      addToast(err?.message || "Unable to create test.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-md">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-slate-900">Create Test</h1>
          <p className="text-sm text-slate-500">Add the basic information to create a new test.</p>
        </div>
      </div>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(handleSave)} className="space-y-6">
          <TestBasicInfoStep
            register={register}
            control={control}
            setValue={methods.setValue}
            errors={formState.errors}
            batches={batches}
            onGenerateLink={handleGenerateLink}
          />

          <div className="flex items-center justify-between">
            <Button variant="secondary" type="button" onClick={() => navigate("/admin/tests")}> 
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save & Continue
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  );
};
