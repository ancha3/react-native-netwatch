import XHRInterceptor from '../XHRInterceptor';

// A minimal stand-in for the global XMLHttpRequest, just good enough to
// exercise open/send/setRequestHeader and the readystatechange flow that
// XHRInterceptor hooks into.
function createFakeXHRClass() {
  return class FakeXMLHttpRequest {
    static HEADERS_RECEIVED = 2;
    static DONE = 4;

    HEADERS_RECEIVED = 2;
    DONE = 4;
    readyState = 0;
    status = 0;
    response: any = null;
    responseURL = '';
    responseType = '';
    timeout = 0;

    private listeners: { [event: string]: Array<() => void> } = {};
    private responseHeaders: { [name: string]: string } = {};

    open(_method: string, _url: string) {}
    setRequestHeader(_header: string, _value: string) {}
    send(_body?: any) {}

    addEventListener(event: string, listener: () => void) {
      this.listeners[event] = this.listeners[event] || [];
      this.listeners[event].push(listener);
    }

    dispatchEvent(event: string) {
      (this.listeners[event] || []).forEach(listener => listener());
    }

    setMockResponseHeaders(headers: { [name: string]: string }) {
      this.responseHeaders = headers;
    }

    getResponseHeader(name: string) {
      return this.responseHeaders[name] ?? null;
    }

    getAllResponseHeaders() {
      return Object.entries(this.responseHeaders)
        .map(([name, value]) => `${name}: ${value}`)
        .join('\r\n');
    }
  };
}

describe('XHRInterceptor', () => {
  let originalGlobalXHR: any;
  let FakeXMLHttpRequest: any;

  beforeEach(() => {
    originalGlobalXHR = (global as any).XMLHttpRequest;
    FakeXMLHttpRequest = createFakeXHRClass();
    (global as any).XMLHttpRequest = FakeXMLHttpRequest;
  });

  afterEach(() => {
    XHRInterceptor.disableInterception();
    (global as any).XMLHttpRequest = originalGlobalXHR;
  });

  it('is disabled by default', () => {
    expect(XHRInterceptor.isInterceptorEnabled()).toBe(false);
  });

  it('invokes the open, setRequestHeader and send callbacks', () => {
    const openCallback = jest.fn();
    const requestHeaderCallback = jest.fn();
    const sendCallback = jest.fn();

    XHRInterceptor.setOpenCallback(openCallback);
    XHRInterceptor.setRequestHeaderCallback(requestHeaderCallback);
    XHRInterceptor.setSendCallback(sendCallback);
    XHRInterceptor.enableInterception();

    const xhr = new FakeXMLHttpRequest();
    xhr.open('GET', 'https://example.com');
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.send('body');

    expect(openCallback).toHaveBeenCalledWith('GET', 'https://example.com', xhr);
    expect(requestHeaderCallback).toHaveBeenCalledWith('Accept', 'application/json', xhr);
    expect(sendCallback).toHaveBeenCalledWith('body', xhr);
  });

  it('invokes the headerReceived callback once readyState reaches HEADERS_RECEIVED', () => {
    const headerReceivedCallback = jest.fn();
    XHRInterceptor.setHeaderReceivedCallback(headerReceivedCallback);
    XHRInterceptor.enableInterception();

    const xhr = new FakeXMLHttpRequest();
    xhr.setMockResponseHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': '42',
    });
    xhr.send();
    xhr.readyState = xhr.HEADERS_RECEIVED;
    xhr.dispatchEvent('readystatechange');

    expect(headerReceivedCallback).toHaveBeenCalledWith('application/json', 42, xhr.getAllResponseHeaders(), xhr);
  });

  it('invokes the response callback once readyState reaches DONE', () => {
    const responseCallback = jest.fn();
    XHRInterceptor.setResponseCallback(responseCallback);
    XHRInterceptor.enableInterception();

    const xhr = new FakeXMLHttpRequest();
    xhr.send();
    xhr.readyState = xhr.DONE;
    xhr.status = 200;
    xhr.response = '{"ok":true}';
    xhr.responseURL = 'https://example.com';
    xhr.responseType = 'text';
    xhr.dispatchEvent('readystatechange');

    expect(responseCallback).toHaveBeenCalledWith(200, 0, '{"ok":true}', 'https://example.com', 'text', xhr);
  });

  it('chains to a function already installed on the prototype instead of overwriting it', () => {
    const previousOpen = jest.fn();
    FakeXMLHttpRequest.prototype.open = previousOpen;

    XHRInterceptor.enableInterception();

    const xhr = new FakeXMLHttpRequest();
    xhr.open('POST', 'https://example.com');

    expect(previousOpen).toHaveBeenCalledWith('POST', 'https://example.com');
  });

  it('restores exactly the function that was installed before enabling', () => {
    const previousSend = jest.fn();
    FakeXMLHttpRequest.prototype.send = previousSend;

    XHRInterceptor.enableInterception();
    expect(FakeXMLHttpRequest.prototype.send).not.toBe(previousSend);

    XHRInterceptor.disableInterception();
    expect(FakeXMLHttpRequest.prototype.send).toBe(previousSend);
  });

  it('does nothing when enabling twice or disabling twice in a row', () => {
    XHRInterceptor.enableInterception();
    const wrappedOpen = FakeXMLHttpRequest.prototype.open;

    XHRInterceptor.enableInterception();
    expect(FakeXMLHttpRequest.prototype.open).toBe(wrappedOpen);

    XHRInterceptor.disableInterception();
    expect(() => XHRInterceptor.disableInterception()).not.toThrow();
  });
});
