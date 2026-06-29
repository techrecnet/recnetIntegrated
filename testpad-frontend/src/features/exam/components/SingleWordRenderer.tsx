import { Input } from "../../../components/ui/Input";

interface SingleWordRendererProps {
  answer: string;
  onChange: (value: string) => void;
}

export const SingleWordRenderer = ({ answer, onChange }: SingleWordRendererProps) => {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-600">Your answer</label>
      <Input
        value={answer}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter answer"
        className="mt-2"
      />
    </div>
  );
};