import { useEffect, useRef, useState, type ChangeEvent } from "react";
import "./App.css";

function App() {
  const [steps, setSteps] = useState<string[]>([""]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isToolbarVisible, setIsToolbarVisible] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const totalSteps = steps.length;
  const canGoPrev = currentStep > 0;
  const canGoNext = currentStep < totalSteps - 1;

  const updateCurrentStep = (value: string) => {
    setSteps((prevSteps) => {
      const nextSteps = [...prevSteps];
      nextSteps[currentStep] = value;
      return nextSteps;
    });
  };

  const goPrev = () => {
    if (!canGoPrev) {
      return;
    }
    setCurrentStep((prevStep) => prevStep - 1);
  };

  const goNext = () => {
    if (!canGoNext) {
      return;
    }
    setCurrentStep((prevStep) => prevStep + 1);
  };

  const addStep = () => {
    setSteps((prevSteps) => {
      const nextSteps = [...prevSteps];
      nextSteps.splice(currentStep + 1, 0, "");
      return nextSteps;
    });
    setCurrentStep((prevStep) => prevStep + 1);
  };

  const deleteCurrentStep = () => {
    if (totalSteps === 1) {
      return;
    }

    setSteps((prevSteps) => prevSteps.filter((_, idx) => idx !== currentStep));
    setCurrentStep((prevStep) => Math.max(0, Math.min(prevStep, totalSteps - 2)));
  };

  const getDateTitle = () => {
    return new Date().toISOString().split("T")[0];
  };

  const exportMarkdown = () => {
    const dateTitle = getDateTitle();
    const markdown = [
      `# ${dateTitle}`,
      "",
      ...steps.flatMap((step, index) => [`## Page ${index + 1}`, "", step, ""]),
    ].join("\n");
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${dateTitle}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importMarkdown = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const normalizedText = text.replace(/\r\n/g, "\n");
      const pageHeadingRegex = /^##\s+.+$/gm;
      const matches = [...normalizedText.matchAll(pageHeadingRegex)];
      let importedSteps: string[] = [];

      if (matches.length > 0) {
        importedSteps = matches
          .map((match, index) => {
            const start = (match.index ?? 0) + match[0].length;
            const end =
              index + 1 < matches.length
                ? (matches[index + 1].index ?? normalizedText.length)
                : normalizedText.length;
            return normalizedText.slice(start, end).trim();
          });
      } else if (normalizedText.includes("\n---\n")) {
        importedSteps = normalizedText
          .split(/\n\s*---\s*\n/g)
          .map((step) => step.trim());
      } else {
        importedSteps = [normalizedText.trim()];
      }

      const normalizedSteps = importedSteps.filter((step) => step.length > 0);

      setSteps(normalizedSteps.length > 0 ? normalizedSteps : [""]);
      setCurrentStep(0);
      event.target.value = "";
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    textareaRef.current?.focus();
  }, [currentStep, steps.length]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.metaKey) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (
        event.key === "+" ||
        (event.key === "=" && event.shiftKey) ||
        event.code === "NumpadAdd"
      ) {
        event.preventDefault();
        addStep();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [canGoNext, canGoPrev, currentStep]);

  return (
    <main className="container">
      {isToolbarVisible && (
        <div className="toolbar">
          <button type="button" onClick={goPrev} disabled={!canGoPrev}>
            Prev
          </button>
          <span className="step-count">
            {currentStep + 1} / {totalSteps}
          </span>
          <button type="button" onClick={goNext} disabled={!canGoNext}>
            Next
          </button>
          <button type="button" onClick={addStep}>
            + Add
          </button>
          <button type="button" onClick={exportMarkdown}>
            Export .md
          </button>
          <button
            type="button"
            onClick={() => {
              fileInputRef.current?.click();
            }}
          >
            Import .md
          </button>
          <button type="button" onClick={deleteCurrentStep} disabled={totalSteps === 1}>
            Delete
          </button>
        </div>
      )}
      <textarea
        ref={textareaRef}
        autoFocus
        value={steps[currentStep]}
        placeholder="Enter your text here..."
        className="showtext"
        onChange={(e) => {
          updateCurrentStep(e.target.value);
        }}
      ></textarea>
      <input
        ref={fileInputRef}
        className="hidden-input"
        type="file"
        accept=".md,text/markdown"
        onChange={importMarkdown}
      />
      <button
        type="button"
        className="floating-toggle"
        onClick={() => {
          setIsToolbarVisible((prev) => !prev);
        }}
      >
        {isToolbarVisible ? "Hide" : "Show"}
      </button>
    </main>
  );
}

export default App;
