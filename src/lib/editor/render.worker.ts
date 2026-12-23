/// <reference lib="webworker" />

import { createRenderCore, type WorkerRequest } from "./render-core";

// The engine itself lives in render-core, so the page can run it too where
// a worker can't.
const handle = createRenderCore((response, transfer = []) =>
  self.postMessage(response, transfer),
);

self.onmessage = (event: MessageEvent<WorkerRequest>) =>
  void handle(event.data);
