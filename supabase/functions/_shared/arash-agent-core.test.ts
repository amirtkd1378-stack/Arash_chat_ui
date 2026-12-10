import {
  classifyTask, rankMemories, assessEvidence, canExecuteTool,
  validateSpecialistLesson, validateProjectTasks, evaluateAnswer,
} from "./arash-agent-core.ts";

Deno.test("complex code request activates bounded council", () => {
  const plan = classifyTask("طراحی معماری پیچیده و امنیتی برای برنامه‌نویسی API");
  if (!plan.useCouncil || plan.maxModelCalls !== 3 || !plan.roles.includes("skeptic")) {
    throw new Error("Expected bounded critic council for complex coding request");
  }
});

Deno.test("simple conversation does not trigger expensive council", () => {
  const plan = classifyTask("سلام، حالت چطوره؟");
  if (plan.useCouncil || plan.maxModelCalls !== 1) throw new Error("Simple chat must use one model call");
});

Deno.test("memory ranking favors relevant project context", () => {
  const rows = [
    { content: "پروژه جرثقیل هیدرولیک با پمپ", memory_layer: "project", importance: 4, confidence: 0.9 },
    { content: "ترجیح رنگ آبی", memory_layer: "profile", importance: 2, confidence: 0.8 },
  ];
  const ranked = rankMemories("پروژه پمپ هیدرولیک", rows);
  if (ranked[0]?.content !== rows[0].content) throw new Error("Relevant project memory should rank first");
});

Deno.test("research evidence rejects malformed and duplicate URLs", () => {
  const result = assessEvidence([
    { title: "A", url: "https://example.org/a", sourceType: "official" },
    { title: "A duplicate", url: "https://example.org/a", sourceType: "community" },
    { title: "Bad", url: "javascript:alert(1)" },
  ]);
  if (result.items.length !== 1 || result.items[0].title !== "A") throw new Error("Evidence filtering failed");
});

Deno.test("sensitive actions require matching explicit approval", () => {
  const tool = { name: "publish", permission: "external_action" as const, enabled: true };
  if (canExecuteTool(tool, null, "h")) throw new Error("Unapproved external action must be blocked");
  if (!canExecuteTool(tool, { approved: true, userId: "u", actionHash: "h" }, "h")) throw new Error("Matching approval should pass");
  if (canExecuteTool(tool, { approved: true, userId: "u", actionHash: "other" }, "h")) throw new Error("Mismatched approval must fail");
});

Deno.test("specialist lessons require human-reviewable structure", () => {
  const result = validateSpecialistLesson({
    specialistId: "s1", title: "درس برق", content: "محتوای آموزشی معتبر و کامل برای یک درس تخصصی برق و الکترونیک.",
    learningObjectives: ["شناخت مدار"], reviewedByHuman: true,
  });
  if (!result.ok) throw new Error(result.errors.join("; "));
});

Deno.test("project dependencies are checked", () => {
  const errors = validateProjectTasks([{ id: "a", title: "A", status: "todo", dependsOn: ["missing"] }]);
  if (!errors.length) throw new Error("Missing dependency should be detected");
});

Deno.test("answer evaluator scores deterministic checks", () => {
  const result = evaluateAnswer({ answer: "پاسخ معتبر آرش", mustInclude: ["آرش"], mustNotInclude: ["قطعی نیست"], minLength: 5 });
  if (!result.passed || result.score !== 100) throw new Error("Expected all deterministic checks to pass");
});
