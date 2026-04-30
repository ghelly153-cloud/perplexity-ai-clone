import { supabase } from "@/services/supabase";
import { inngest } from "./client";

// ✅ Function 1: Process Task
export const processTask = inngest.createFunction(
  {
    id: "process-task",
    triggers: [{ event: "app/task.created" }],
  },
  async ({ event, step }) => {
    const result = await step.run("handle-task", async () => {
      return { processed: true, id: event.data.id };
    });

    await step.sleep("pause", "1s");

    return {
      message: `Task ${event.data.id} complete`,
      result,
    };
  },
);

export const llmModel = inngest.createFunction(
  {
    id: "llm-model",
    triggers: [{ event: "llm-model" }],
  },
  async ({ event, step }) => {
    // ✅ Step 1: Call GROQ inside step.run
    const text = await step.run("call-groq-api", async () => {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
              {
                role: "user",
                content:
                  "Summarize and explain in clean markdown:\n\n" +
                  event.data.searchInput +
                  "\n\n" +
                  JSON.stringify(event.data.searchResult),
              },
            ],
          }),
        },
      );

      const aiResp = await response.json();
      console.log("AI RESPONSE:", aiResp);

      // ✅ Handle errors inside the step
      if (aiResp?.error) {
        throw new Error("GROQ API Error: " + aiResp.error.message);
      }

      return aiResp?.choices?.[0]?.message?.content || "No response";
    });

    // ✅ Step 2: Save to Supabase
    await step.run("save-to-db", async () => {
      const { data, error } = await supabase
        .from("Chats")
        .update({ aiResp: text })
        .eq("id", event.data.recordId)
        .select();

      if (error) {
        console.log("DB ERROR:", error);
        throw new Error("DB save failed: " + error.message);
      }

      console.log("Saved to DB:", data);
      return data;
    });

    return { success: true, text };
  },
);
