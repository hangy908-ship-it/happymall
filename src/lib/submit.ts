import { pauseForNet } from "@/lib/format";

export async function runSubmit() {
  return pauseForNet(false);
}
