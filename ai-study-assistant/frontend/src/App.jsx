import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import {
  BookOpen,
  UploadCloud,
  FileText,
  MessageSquare,
  FileSpreadsheet,
  Layers,
  Send,
  Copy,
  Check,
  Download,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RotateCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function App() {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("ask"); // "ask" | "summary" | "flashcards"

  // Ask AI Tutor state
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [qaResult, setQaResult] = useState(null);
  const [showSources, setShowSources] = useState(false);

  // Study Aid state
  const [loadingAid, setLoadingAid] = useState(false);
  const [summary, setSummary] = useState("");
  const [flashcards, setFlashcards] = useState([]);
  const [flippedCards, setFlippedCards] = useState({});

  // UI feedback state
  const [copiedTarget, setCopiedTarget] = useState("");
  const [error, setError] = useState("");

  const handleFileSelect = (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    setError("");
    setFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    handleFileSelect(droppedFile);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please choose a PDF file first.");
      return;
    }

    setUploading(true);
    setError("");
    setUploadResult(null);
    setQaResult(null);
    setSummary("");
    setFlashcards([]);
    setFlippedCards({});

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://127.0.0.1:8000/upload-pdf", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Upload failed.");
      setUploadResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setAsking(true);
    setError("");
    setShowSources(false);

    try {
      const response = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, top_k: 4 }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Failed to get answer.");
      setQaResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  };

  const handleGenerateAid = async (mode) => {
    setLoadingAid(true);
    setError("");

    try {
      const response = await fetch("http://127.0.0.1:8000/study-aid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, count: 6 }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Generation failed.");

      if (mode === "summary") {
        setSummary(data.summary);
      } else {
        setFlashcards(data.flashcards || []);
        setFlippedCards({});
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAid(false);
    }
  };

  const toggleCard = (idx) => {
    setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopy = async (text, target) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(""), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  };

  const downloadMarkdownFile = (content, suffix) => {
    const baseName = uploadResult?.filename
      ? uploadResult.filename.replace(/\.pdf$/i, "")
      : "study-notes";
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${baseName}-${suffix}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportSummary = () => {
    if (!summary) return;
    const header = `# Revision Summary: ${uploadResult?.filename || "Study Notes"}\n\n`;
    downloadMarkdownFile(header + summary, "summary");
  };

  const handleExportFlashcards = () => {
    if (!flashcards.length) return;
    const header = `# Flashcards: ${uploadResult?.filename || "Study Notes"}\n\n`;
    const body = flashcards
      .map(
        (card, i) =>
          `### Card ${i + 1}\n**Q:** ${card.question}\n\n**A:** ${card.answer}`
      )
      .join("\n\n---\n\n");
    downloadMarkdownFile(header + body, "flashcards");
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Subtle top ambient glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-indigo-500/[0.07] to-transparent" />

      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-20 border-b border-zinc-800/80 bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-zinc-100">
                StudyCopilot
              </h1>
              <p className="text-xs text-zinc-500">
                RAG Document Intelligence
              </p>
            </div>
          </div>

          {uploadResult && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Index Active
            </div>
          )}
        </div>
      </nav>

      {/* Main Content Layout */}
      <main className="mx-auto max-w-6xl px-6 py-8">
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* LEFT SIDEBAR: Document Upload & Metadata */}
          <aside className="lg:col-span-4 space-y-5">
            <form
              onSubmit={handleUpload}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 shadow-xl shadow-black/20 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-zinc-200">
                  Study Material
                </h2>
                <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                  PDF Only
                </span>
              </div>

              {/* Drag & Drop Area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`group cursor-pointer rounded-xl border border-dashed p-6 text-center transition-all ${
                  isDragging
                    ? "border-indigo-400 bg-indigo-500/10"
                    : file
                    ? "border-indigo-500/40 bg-zinc-950/60"
                    : "border-zinc-700/80 bg-zinc-950/40 hover:border-zinc-500 hover:bg-zinc-900/80"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                  className="hidden"
                />

                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800/80 text-zinc-400 group-hover:text-indigo-400 transition">
                  {file ? (
                    <FileText className="h-5 w-5 text-indigo-400" />
                  ) : (
                    <UploadCloud className="h-5 w-5" />
                  )}
                </div>

                {file ? (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-zinc-200 truncate px-2">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB • Click to change
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-zinc-300">
                      Drop your lecture PDF here
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      or click to browse files
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={uploading || !file}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {uploading ? (
                  <>
                    <RotateCw className="h-4 w-4 animate-spin" />
                    Building Vector Index...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Process & Index PDF
                  </>
                )}
              </button>
            </form>

            {/* Active Document Stats Card */}
            {uploadResult && (
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-400">
                      Indexed Document
                    </p>
                    <p className="text-sm font-semibold text-zinc-100 truncate">
                      {uploadResult.filename}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
                    <p className="text-[11px] text-zinc-500">Total Pages</p>
                    <p className="mt-0.5 text-lg font-semibold text-zinc-100">
                      {uploadResult.total_pages}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
                    <p className="text-[11px] text-zinc-500">Vector Chunks</p>
                    <p className="mt-0.5 text-lg font-semibold text-indigo-400">
                      {uploadResult.total_chunks}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </aside>

          {/* RIGHT WORKSPACE: Study Tools */}
          <section className="lg:col-span-8">
            {!uploadResult ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800/80 bg-zinc-900/30 px-6 py-20 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/70 text-zinc-400">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="text-base font-medium text-zinc-200">
                  No document loaded yet
                </h3>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-zinc-500">
                  Upload a lecture PDF on the left to unlock AI Q&A with page citations, instant revision summaries, and interactive flashcards.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Segmented Pill Navigation */}
                <div className="inline-flex w-full rounded-xl border border-zinc-800/80 bg-zinc-900/70 p-1">
                  <button
                    onClick={() => setActiveTab("ask")}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition ${
                      activeTab === "ask"
                        ? "bg-zinc-800 text-white shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Ask Tutor
                  </button>
                  <button
                    onClick={() => setActiveTab("summary")}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition ${
                      activeTab === "summary"
                        ? "bg-zinc-800 text-white shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Revision Summary
                  </button>
                  <button
                    onClick={() => setActiveTab("flashcards")}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition ${
                      activeTab === "flashcards"
                        ? "bg-zinc-800 text-white shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Flashcards
                  </button>
                </div>

                {/* TAB 1: ASK AI TUTOR */}
                {activeTab === "ask" && (
                  <div className="space-y-5">
                    <form onSubmit={handleAsk} className="relative">
                      <input
                        type="text"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Ask anything from your notes..."
                        className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/70 py-3.5 pl-4 pr-28 text-sm text-zinc-100 placeholder-zinc-500 shadow-inner focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      <button
                        type="submit"
                        disabled={asking || !question.trim()}
                        className="absolute right-2 top-2 bottom-2 flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40 transition"
                      >
                        {asking ? (
                          <RotateCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            <span>Ask</span>
                            <Send className="h-3 w-3" />
                          </>
                        )}
                      </button>
                    </form>

                    {qaResult && (
                      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6 space-y-5">
                        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                          <div className="flex items-center gap-2 text-xs font-medium text-indigo-400">
                            <Sparkles className="h-3.5 w-3.5" />
                            Grounded Answer
                          </div>
                          <button
                            onClick={() => handleCopy(qaResult.answer, "answer")}
                            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/60 px-2.5 py-1 text-xs text-zinc-300 hover:border-zinc-700 hover:text-white transition"
                          >
                            {copiedTarget === "answer" ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>

                        <div className="prose prose-invert prose-sm max-w-none text-zinc-200 leading-relaxed">
                          <ReactMarkdown>{qaResult.answer}</ReactMarkdown>
                        </div>

                        {/* Collapsible Citations */}
                        <div className="border-t border-zinc-800/80 pt-3">
                          <button
                            onClick={() => setShowSources(!showSources)}
                            className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition"
                          >
                            {showSources ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                            {showSources ? "Hide" : "View"} {qaResult.sources.length} Source Passages
                          </button>

                          {showSources && (
                            <div className="mt-3 grid grid-cols-1 gap-2.5">
                              {qaResult.sources.map((src) => (
                                <div
                                  key={src.chunk_id}
                                  className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3.5 text-xs"
                                >
                                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium">
                                    <span className="text-zinc-300">
                                      Chunk #{src.chunk_id}
                                    </span>
                                    <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-indigo-300">
                                      {(src.score * 100).toFixed(0)}% match
                                    </span>
                                  </div>
                                  <p className="text-zinc-400 leading-relaxed">
                                    {src.text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: REVISION SUMMARY */}
                {activeTab === "summary" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
                      <div>
                        <h3 className="text-sm font-medium text-zinc-200">
                          Exam Revision Sheet
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Synthesizes key concepts, terms, and takeaways.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {summary && (
                          <>
                            <button
                              onClick={() => handleCopy(summary, "summary")}
                              className="flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-800/80 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700 transition"
                            >
                              {copiedTarget === "summary" ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {copiedTarget === "summary" ? "Copied" : "Copy"}
                            </button>
                            <button
                              onClick={handleExportSummary}
                              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Export .md
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => handleGenerateAid("summary")}
                          disabled={loadingAid}
                          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40 transition"
                        >
                          {loadingAid ? (
                            <>
                              <RotateCw className="h-3.5 w-3.5 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              {summary ? "Regenerate" : "Generate Summary"}
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {summary && (
                      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6 prose prose-invert prose-sm max-w-none text-zinc-200 leading-relaxed">
                        <ReactMarkdown>{summary}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: INTERACTIVE FLASHCARDS */}
                {activeTab === "flashcards" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
                      <div>
                        <h3 className="text-sm font-medium text-zinc-200">
                          Active Recall Deck
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Click any card to flip between question and answer.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {flashcards.length > 0 && (
                          <button
                            onClick={handleExportFlashcards}
                            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Export .md
                          </button>
                        )}

                        <button
                          onClick={() => handleGenerateAid("flashcards")}
                          disabled={loadingAid}
                          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40 transition"
                        >
                          {loadingAid ? (
                            <>
                              <RotateCw className="h-3.5 w-3.5 animate-spin" />
                              Building Deck...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              {flashcards.length > 0 ? "New Deck" : "Generate 6 Cards"}
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {flashcards.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {flashcards.map((card, idx) => {
                          const isFlipped = !!flippedCards[idx];
                          return (
                            <div
                              key={idx}
                              onClick={() => toggleCard(idx)}
                              className={`group cursor-pointer rounded-2xl border p-5 transition-all duration-200 min-h-[170px] flex flex-col justify-between ${
                                isFlipped
                                  ? "border-indigo-500/50 bg-indigo-950/20 shadow-lg shadow-indigo-950/20"
                                  : "border-zinc-800/80 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900/80"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                                    isFlipped ? "text-emerald-400" : "text-indigo-400"
                                  }`}
                                >
                                  {isFlipped ? `Answer • 0${idx + 1}` : `Question • 0${idx + 1}`}
                                </span>
                                <RotateCw className="h-3.5 w-3.5 text-zinc-600 group-hover:text-zinc-400 transition" />
                              </div>

                              <p className="my-4 text-sm text-zinc-100 leading-relaxed">
                                {isFlipped ? card.answer : card.question}
                              </p>

                              <div className="text-[11px] text-zinc-500">
                                {isFlipped ? "Tap to flip back" : "Tap to reveal answer"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}