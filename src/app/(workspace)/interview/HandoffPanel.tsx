"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import {
  briefToJson,
  briefToMarkdown,
  clientQuestionsToText,
  contextToMarkdown,
  planPromptToMarkdown,
} from "@/engine";
import { useBrief } from "@/engine/store/BriefProvider";
import { GlassButton } from "@/components/glass/GlassButton";
import { Card } from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useToast } from "@/components/ui/Toast";

type ExportSpec = {
  id: string;
  label: string;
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
  const [activeTab, setActiveTab] = useState("brief-md");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const exportsList: ExportSpec[] = [
    {
      id: "brief-md",
      label: "Brief",
      filename: "brief.md",
      mimeType: "text/markdown;charset=utf-8",
      content: briefToMarkdown(brief),
    },
    {
      id: "context-md",
      label: "Context",
      filename: "context.md",
      mimeType: "text/markdown;charset=utf-8",
      content: contextToMarkdown(brief),
    },
    {
      id: "plan-prompt-md",
      label: "Plan prompt",
      filename: "plan-prompt.md",
      mimeType: "text/markdown;charset=utf-8",
      content: planPromptToMarkdown(brief),
    },
    {
      id: "client-questions-txt",
      label: "Client questions",
      filename: "client-questions.txt",
      mimeType: "text/plain;charset=utf-8",
      content: clientQuestionsToText(brief),
    },
    {
      id: "brief-json",
      label: "JSON",
      filename: "brief.json",
      mimeType: "application/json;charset=utf-8",
      content: briefToJson(brief),
    },
  ];

  const handleCopy = async (item: ExportSpec) => {
    try {
      await navigator.clipboard.writeText(item.content);
      show(`${item.filename} copied`);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 2000);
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
      show(`Started ${exportsList.length} downloads`);
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <section id="handoff" aria-labelledby="handoff-heading" className="mt-8">
      <Card className="stroke-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="handoff-heading"
            className="font-sub text-2xl leading-8 font-bold text-foreground"
          >
            Hand-off
          </h2>
          <GlassButton
            variant="glass"
            disabled={downloadingAll}
            onClick={() => void handleDownloadAll()}
          >
            {downloadingAll ? "Downloading…" : "Download all"}
          </GlassButton>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(String(value))}>
          <TabsList className="h-auto flex-wrap justify-start">
            {exportsList.map((item) => (
              <TabsTrigger key={item.id} value={item.id} className="h-11 flex-none">
                <span>{item.label}</span>
                <span className="text-xs text-muted-foreground">{item.filename}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {exportsList.map((item) => {
            const isJson = item.id === "brief-json";
            const copied = copiedId === item.id;
            return (
              <TabsContent key={item.id} value={item.id} className="pt-4">
                <div className="relative">
                  <div className="absolute top-2 right-2 z-10 flex gap-2">
                    <GlassButton
                      variant="glass"
                      onClick={() => void handleCopy(item)}
                    >
                      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      {copied ? "Copied" : "Copy"}
                    </GlassButton>
                    <GlassButton
                      variant="square"
                      aria-label={`Download ${item.filename}`}
                      onClick={() => handleDownload(item)}
                    >
                      <Download aria-hidden="true" />
                    </GlassButton>
                  </div>
                  <pre
                    tabIndex={0}
                    role="region"
                    aria-label={`${item.filename} preview`}
                    className={`max-h-96 overflow-auto rounded-lg border-2 border-foreground bg-background p-4 pt-16 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                      isJson
                        ? "font-mono text-[13px] leading-5"
                        : "font-sans text-sm leading-[22px] whitespace-pre-wrap"
                    }`}
                  >
                    {item.content}
                  </pre>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </Card>
    </section>
  );
}
