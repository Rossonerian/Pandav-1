"use client";

import { useState } from "react";
import {
  briefToJson,
  briefToMarkdown,
  clientQuestionsToText,
  contextToMarkdown,
  planPromptToMarkdown,
} from "@/engine";
import { useBrief } from "@/engine/store/BriefProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";

type ExportSpec = {
  id: string;
  filename: string;
  mimeType: string;
  content: string;
};

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function HandoffPanel() {
  const { brief } = useBrief();
  const { show } = useToast();
  const [downloadingAll, setDownloadingAll] = useState(false);

  const exportsList: ExportSpec[] = [
    {
      id: "brief-md",
      filename: "brief.md",
      mimeType: "text/markdown;charset=utf-8",
      content: briefToMarkdown(brief),
    },
    {
      id: "context-md",
      filename: "context.md",
      mimeType: "text/markdown;charset=utf-8",
      content: contextToMarkdown(brief),
    },
    {
      id: "plan-prompt-md",
      filename: "plan-prompt.md",
      mimeType: "text/markdown;charset=utf-8",
      content: planPromptToMarkdown(brief),
    },
    {
      id: "client-questions-txt",
      filename: "client-questions.txt",
      mimeType: "text/plain;charset=utf-8",
      content: clientQuestionsToText(brief),
    },
    {
      id: "brief-json",
      filename: "brief.json",
      mimeType: "application/json;charset=utf-8",
      content: briefToJson(brief),
    },
  ];

  const handleCopy = async (item: ExportSpec) => {
    try {
      await navigator.clipboard.writeText(item.content);
      show(`${item.filename} copied`);
    } catch {
      show("Copy failed — select the text manually");
    }
  };

  const handleDownload = (item: ExportSpec) => {
    triggerDownload(item.filename, item.content, item.mimeType);
    show(`Downloaded ${item.filename}`);
  };

  const handleDownloadAll = async () => {
    if (downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (let i = 0; i < exportsList.length; i += 1) {
        const item = exportsList[i];
        triggerDownload(item.filename, item.content, item.mimeType);
        if (i < exportsList.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }
      show("Downloaded all 5 hand-off files");
    } finally {
      setDownloadingAll(false);
    }
  };

  const tabs: TabItem[] = exportsList.map((item) => ({
    id: item.id,
    label: item.filename,
    content: (
      <div className="flex flex-col gap-3">
        <pre
          tabIndex={0}
          className="max-h-96 overflow-auto rounded-md border border-line bg-paper p-4 font-mono text-xs leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {item.content}
        </pre>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleCopy(item)}
          >
            Copy
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => handleDownload(item)}
          >
            Download
          </Button>
        </div>
      </div>
    ),
  }));

  return (
    <section id="handoff" aria-labelledby="handoff-heading" className="mt-8">
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="handoff-heading"
            className="font-heading text-lg font-semibold text-ink"
          >
            Hand-off
          </h2>
          <Button
            type="button"
            variant="primary"
            disabled={downloadingAll}
            onClick={() => void handleDownloadAll()}
          >
            {downloadingAll ? "Downloading…" : "Download all"}
          </Button>
        </div>
        <Tabs tabs={tabs} label="Hand-off exports" />
      </Card>
    </section>
  );
}
