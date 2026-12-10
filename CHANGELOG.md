# Changelog (Current version: 1.3.19)

### Version 1.3.19

News
- Fix [CVE-2023-30533](https://nvd.nist.gov/vuln/detail/CVE-2023-30533) (upstream issue [#223](https://github.com/odemolliens/react-native-netwatch/issues/223)) by upgrading SheetJS `xlsx` from the vulnerable npm release 0.18.x to 0.20.3 from the official SheetJS CDN
- Import `NetInfoState` from `@react-native-community/netinfo` instead of its private `src/internal/types` path

### Version 1.3.18

News
- Replace the deep import of React Native's internal `XHRInterceptor` (removed in RN 0.88) with Netwatch's own `src/Core/XHRInterceptor.ts`, which wraps `XMLHttpRequest.prototype` directly and chains to whatever `open`/`send`/`setRequestHeader` were already installed, so it can coexist with other XHR-based tools (Reactotron, Instabug, React Native's element inspector, ...)

### Version 1.2.8

News
- Fix #94: Remove deprecated method EventEmitter.removeListener
- Update dependencies according to Snyk reports

### Version 1.2.7

News
- Fix #89 #54: Be able to intercept http request on some projects
- Update `@react-native-clipboard/clipboard`

### Version 1.2.6

News
- Support RN 0.64.1 and inlineRequires
- Update sample/example app

### Version 1.2.5

News
- Fix issue linked to `react-native-json-tree` which appeared when the app use `inlineRequires` mode

### Version 1.2.4

News
- Fix close event not responding well

### Version 1.2.3

News
- Some bugfixes and code improvements

### Version 1.2.2

News
- Show stats between success/warning/failure requests
- Log connectivity change
- Can customize redux action to view them easily on Netwatch

New props:
- `showStats`: to display/hide stats indicator
- `reduxConfig`: to customize redux cells on Netwatch

### Version 1.1.0

News
- Add an item when the connection status change
- Display json responses as a json tree in detail page
- Netwatch can be displayed via:
    - The shake event (per default)
    - `visible` props, to display/hide via an external button .eg

New props:
- `visible`: to display/hide Netwatch without the shake event
- `onPressClose`: action which will be called when the user will press the exit button

### Version 1.0.3

Improvements
- Use okhttp version from app side via `okhttpVersion` key (android)
- Some bugfixes

### Version 1.0.0
- Library created
