import axios from "axios";

export async function POST(req) {
  try {
    const { runId } = await req.json();

    if (!runId) {
      return new Response(JSON.stringify({ error: "runId is required" }), {
        status: 400,
      });
    }

    const result = await axios.get(`http://127.0.0.1:8288/v1/runs/${runId}`, {
      headers: {
        Authorization: `Bearer ${process.env.INNGEST_SIGNING_KEY}`,
      },
    });

    return new Response(JSON.stringify(result.data), {
      status: 200,
    });
  } catch (error) {
    console.log("ERROR:", error.response?.data || error.message);

    return new Response(
      JSON.stringify({
        error: error.response?.data || "Failed to fetch run status",
      }),
      { status: 500 },
    );
  }
}
