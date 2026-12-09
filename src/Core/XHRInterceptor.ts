// Netwatch's own network interceptor.
//
// React Native 0.88 no longer exports an XHRInterceptor module (it moved once
// already, in 0.79, and the private path it lives at today carries no semver
// promise). Rather than depend on React Native internals, this wraps the
// standard XMLHttpRequest prototype directly - fetch and every XHR-based
// library (including React Native's own fetch polyfill) go through it.
//
// Unlike React Native's XHRInterceptor, which keeps a single global callback
// slot per hook, this chains to whatever open/send/setRequestHeader were
// already installed on the prototype when enableInterception() is called.
// That lets Netwatch coexist with other tools (Reactotron, the element
// inspector, ...) that also patch XMLHttpRequest, instead of the last one to
// call enableInterception() silently overwriting the others' hooks.

// Loosely typed (`any`) on purpose: callers (e.g. RNLogger) pass callbacks
// typed against their own view of the xhr/method/headers shapes, which don't
// line up 1:1 with the DOM lib's XMLHttpRequest type.
type XHROpenCallback = (method: any, url: any, xhr: any) => void;
type XHRSendCallback = (data: any, xhr: any) => void;
type XHRRequestHeaderCallback = (header: any, value: any, xhr: any) => void;
type XHRHeaderReceivedCallback = (
  responseContentType: any,
  responseSize: any,
  allHeaders: any,
  xhr: any,
) => void;
type XHRResponseCallback = (
  status: any,
  timeout: any,
  response: any,
  responseURL: any,
  responseType: any,
  xhr: any,
) => void;

let openCallback: XHROpenCallback | null = null;
let sendCallback: XHRSendCallback | null = null;
let requestHeaderCallback: XHRRequestHeaderCallback | null = null;
let headerReceivedCallback: XHRHeaderReceivedCallback | null = null;
let responseCallback: XHRResponseCallback | null = null;

let isInterceptorEnabled = false;

// Whatever open/send/setRequestHeader were installed right before
// enableInterception() ran. disableInterception() hands control back to
// exactly these, instead of React Native's original functions, so it never
// clobbers another tool that wrapped XMLHttpRequest first.
let previousOpen: any = null;
let previousSend: any = null;
let previousSetRequestHeader: any = null;

const XHRInterceptor = {
  /**
   * Invoked before XMLHttpRequest.open(...) is called.
   */
  setOpenCallback(callback: XHROpenCallback) {
    openCallback = callback;
  },

  /**
   * Invoked before XMLHttpRequest.send(...) is called.
   */
  setSendCallback(callback: XHRSendCallback) {
    sendCallback = callback;
  },

  /**
   * Invoked before XMLHttpRequest.setRequestHeader(...) is called.
   */
  setRequestHeaderCallback(callback: XHRRequestHeaderCallback) {
    requestHeaderCallback = callback;
  },

  /**
   * Invoked after xhr's readyState becomes xhr.HEADERS_RECEIVED.
   */
  setHeaderReceivedCallback(callback: XHRHeaderReceivedCallback) {
    headerReceivedCallback = callback;
  },

  /**
   * Invoked after xhr's readyState becomes xhr.DONE.
   */
  setResponseCallback(callback: XHRResponseCallback) {
    responseCallback = callback;
  },

  isInterceptorEnabled(): boolean {
    return isInterceptorEnabled;
  },

  enableInterception() {
    if (isInterceptorEnabled) {
      return;
    }

    const XHR: any = (globalThis as any).XMLHttpRequest;
    previousOpen = XHR.prototype.open;
    previousSend = XHR.prototype.send;
    previousSetRequestHeader = XHR.prototype.setRequestHeader;

    XHR.prototype.open = function (method: string, url: string, ...rest: Array<any>) {
      if (openCallback) {
        openCallback(method, url, this);
      }
      return previousOpen.apply(this, [method, url, ...rest]);
    };

    XHR.prototype.setRequestHeader = function (header: string, value: string) {
      if (requestHeaderCallback) {
        requestHeaderCallback(header, value, this);
      }
      return previousSetRequestHeader.apply(this, [header, value]);
    };

    XHR.prototype.send = function (body: any) {
      if (sendCallback) {
        sendCallback(body, this);
      }
      if (this.addEventListener) {
        this.addEventListener(
          'readystatechange',
          () => {
            if (!isInterceptorEnabled) {
              return;
            }
            if (this.readyState === this.HEADERS_RECEIVED) {
              const contentTypeString = this.getResponseHeader('Content-Type');
              const contentLengthString = this.getResponseHeader('Content-Length');
              let responseContentType;
              let responseSize;
              if (contentTypeString) {
                responseContentType = contentTypeString.split(';')[0];
              }
              if (contentLengthString) {
                responseSize = parseInt(contentLengthString, 10);
              }
              if (headerReceivedCallback) {
                headerReceivedCallback(responseContentType, responseSize, this.getAllResponseHeaders(), this);
              }
            }
            if (this.readyState === this.DONE) {
              if (responseCallback) {
                responseCallback(this.status, this.timeout, this.response, this.responseURL, this.responseType, this);
              }
            }
          },
          false,
        );
      }
      return previousSend.apply(this, [body]);
    };

    isInterceptorEnabled = true;
  },

  // Unpatch XMLHttpRequest methods, restoring whatever was installed before
  // enableInterception() ran, and remove the callbacks.
  disableInterception() {
    if (!isInterceptorEnabled) {
      return;
    }
    isInterceptorEnabled = false;

    const XHR: any = (globalThis as any).XMLHttpRequest;
    XHR.prototype.open = previousOpen;
    XHR.prototype.send = previousSend;
    XHR.prototype.setRequestHeader = previousSetRequestHeader;

    previousOpen = null;
    previousSend = null;
    previousSetRequestHeader = null;

    openCallback = null;
    sendCallback = null;
    requestHeaderCallback = null;
    headerReceivedCallback = null;
    responseCallback = null;
  },
};

export default XHRInterceptor;
