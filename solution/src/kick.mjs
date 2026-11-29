// Ask the background function to handle whatever is waiting.
export async function kick(origin, fetchFn = fetch) {
  const res = await fetchFn(`${origin}/api/process`, {
    method: "POST",
    headers: { "x-process-key": process.env.PROCESS_KEY ?? "" },
  });
  return res.status;
}
