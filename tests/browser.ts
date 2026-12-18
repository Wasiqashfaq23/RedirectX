/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API/CDP response envelopes are asserted at runtime. */
/** Browser automation through Chrome's DevTools protocol; no downloaded driver required. */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { waitFor } from './runtime.js';
export class Browser {
  constructor(private readonly origin = 'http://localhost:5173') {}
  process!: ChildProcess;
  socket!: WebSocket;
  sequence = 0;
  pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
  async start() {
    mkdirSync('.artifacts/browser', { recursive: true });
    this.process = spawn(
      process.env.CHROME_PATH ?? '/opt/google/chrome/chrome',
      [
        '--headless=new',
        '--disable-extensions',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--remote-debugging-port=9333',
        `--user-data-dir=${resolve('.artifacts/browser')}`,
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    const target = await waitFor(async () => {
      try {
        return (await (await fetch('http://localhost:9333/json')).json()).find(
          (t: { type: string }) => t.type === 'page',
        );
      } catch {
        return undefined;
      }
    });
    this.socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise<void>((resolve, reject) => {
      this.socket.onopen = () => resolve();
      this.socket.onerror = () => reject(new Error('CDP connection failed'));
    });
    this.socket.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id) {
        const p = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) p?.reject(new Error(JSON.stringify(m.error)));
        else p?.resolve(m.result);
      }
    };
    await this.call('Page.enable');
    await this.call('Runtime.enable');
    await this.call('DOM.enable');
    await this.call('Browser.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: resolve('.artifacts/downloads'),
    });
  }
  call(method: string, params: object = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      const id = ++this.sequence;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('CDP timed out: ' + method));
      }, 15000);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async js(expression: string) {
    const r = await this.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.text + JSON.stringify(r.exceptionDetails.exception));
    return r.result.value;
  }
  async go(path: string) {
    await this.call('Page.navigate', { url: new URL(path, this.origin).href });
    await waitFor(
      async () => await this.js("document.readyState==='complete' && !!document.querySelector('h1')"),
    );
  }
  async text() {
    return this.js('document.body.innerText');
  }
  async until(text: string) {
    await waitFor(async () => String(await this.text()).includes(text));
  }
  async click(text: string) {
    await this.js(
      `(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!b)throw Error('Missing button '+${JSON.stringify(text)});b.click()})()`,
    );
  }
  async fill(selector: string, value: string) {
    await this.js(
      `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing input');Object.getOwnPropertyDescriptor(e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`,
    );
  }
  async select(selector: string, value: string) {
    await waitFor(
      async () =>
        await this.js(
          `!!document.querySelector(${JSON.stringify(selector)})?.querySelector('option[value="${value}"]')`,
        ),
    );
    await this.js(
      `(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`,
    );
  }
  async upload(selector: string, path: string) {
    const root = await this.call('DOM.getDocument');
    const { nodeId } = await this.call('DOM.querySelector', { nodeId: root.root.nodeId, selector });
    await this.call('DOM.setFileInputFiles', { nodeId, files: [resolve(path)] });
  }
  async close() {
    this.socket?.close();
    this.process?.kill('SIGTERM');
  }
}
