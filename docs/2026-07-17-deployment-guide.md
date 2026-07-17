# 2026-07-17 임시우 용돈관리 배포 안내

## 준비물

- 가족용 Google 계정
- 새 Google Spreadsheet 1개
- Node.js 22 이상과 npm
- 인터넷 연결

이 웹앱은 별도 로그인 화면이 없습니다. 배포 URL을 아는 사람은 거래를 조회·추가·수정·삭제할 수 있으므로 가족에게만 URL을 공유하세요.

## 1. Spreadsheet 만들기

1. Google Drive에서 새 Google Spreadsheet를 만듭니다.
2. 파일 이름을 `임시우 용돈관리 데이터`로 지정합니다.
3. Spreadsheet URL에서 `/d/`와 `/edit` 사이 문자열을 복사합니다. 이것이 `SPREADSHEET_ID`입니다.
4. `Transactions` 시트는 직접 만들지 않아도 됩니다. 웹앱 최초 실행 시 열 10개와 함께 자동 생성됩니다.

## 2. Apps Script 프로젝트 만들기

1. [Google Apps Script](https://script.google.com/)에서 새 프로젝트를 만듭니다.
2. 프로젝트 이름을 `임시우 용돈관리`로 지정합니다.
3. 프로젝트 설정에서 시간대를 `대한민국 (GMT+09:00)`으로 지정합니다.
4. 프로젝트 설정의 스크립트 ID를 복사합니다.
5. 프로젝트 루트에서 `2026-07-17-clasp.example.json`을 `.clasp.json`으로 복사합니다.
6. `.clasp.json`의 `scriptId` 값을 실제 스크립트 ID로 교체합니다.

`.clasp.json` 완성 예시:

```json
{
  "scriptId": "실제_스크립트_ID",
  "rootDir": "src"
}
```

## 3. Script Properties 설정

현재 프로젝트에는 2026-07-17에 제공된 Spreadsheet ID가 기본값으로 연결되어 있습니다. 다른 Spreadsheet로 이전할 때는 Apps Script 프로젝트의 `프로젝트 설정 → 스크립트 속성`에서 다음 값을 추가하면 기본값보다 우선 적용됩니다.

| 속성 | 값 |
|---|---|
| `SPREADSHEET_ID` | 1단계에서 복사한 실제 Spreadsheet ID |

캐릭터 이미지는 `2026-07-17-CharacterAsset.html`에 포함되어 있으므로 별도의 Drive 업로드나 이미지 URL 설정이 필요하지 않습니다.

## 4. 설치와 업로드

PowerShell에서 프로젝트 폴더로 이동한 뒤 다음 순서로 실행합니다.

```powershell
npm install
npm run build:assets
npm test
npx clasp login
npm run push
```

pnpm을 사용하는 환경에서는 `pnpm install`, `pnpm run build:assets`, `pnpm test`, `pnpm exec clasp login`, `pnpm run push`를 같은 순서로 실행해도 됩니다.

정상 결과:

- 자산 빌드가 `768x512, mode=RGBA`를 출력합니다.
- 테스트 10개 이상이 모두 통과합니다.
- clasp가 `appsscript.json`, 날짜 기반 `.gs`·`.html` 파일을 업로드했다고 표시합니다.

## 5. 웹앱 배포

1. `npm run open`으로 Apps Script 프로젝트를 엽니다.
2. 우측 상단 `배포 → 새 배포`를 선택합니다.
3. 유형은 `웹 앱`을 선택합니다.
4. 설명은 `2026-07-17 첫 배포`로 입력합니다.
5. 실행 사용자는 `나`로 지정합니다.
6. 액세스 사용자는 `모든 사용자`로 지정합니다.
7. 권한을 승인하고 생성된 `/exec` URL을 복사합니다.

소스를 수정한 후에는 `npm run push`만 실행해서 끝내지 마세요. `배포 → 배포 관리 → 수정 → 새 버전` 순서로 웹앱을 반드시 재배포해야 실제 가족용 URL에 변경 사항이 반영됩니다.

## 6. 배포 검증

검증 시작 전에 홈의 잔액을 기록합니다.

1. `용돈 받기`에서 아빠, 10,000원, 내용 `배포 테스트 용돈`을 저장합니다.
2. 홈 잔액이 10,000원 증가하고 이번 달 받은 돈이 갱신되는지 확인합니다.
3. `지출하기`에서 간식, 2,500원, 내용 `배포 테스트 간식`을 저장합니다.
4. 홈 잔액이 시작 금액보다 7,500원 커졌는지 확인합니다.
5. 내역에서 두 거래가 최신순으로 보이는지 확인합니다.
6. 지출 거래를 3,000원으로 수정하고 잔액이 즉시 바뀌는지 확인합니다.
7. 테스트 거래 두 개를 모두 삭제합니다.
8. 홈 잔액이 검증 시작 전 금액으로 돌아왔는지 확인합니다.
9. Spreadsheet의 `Transactions` 시트에 다음 헤더가 있는지 확인합니다.

```text
ID | Date | Type | Amount | Category | Description | Memo | From | CreatedAt | UpdatedAt
```

## 7. 문제 해결

- `SPREADSHEET_ID를 설정해 주세요`: Script Properties의 이름과 값을 다시 확인합니다.
- `거래를 찾을 수 없습니다`: 다른 기기에서 이미 삭제했을 수 있습니다. 내역 화면을 다시 불러옵니다.
- 수정했는데 배포 화면이 그대로임: Apps Script에서 새 버전으로 재배포했는지 확인합니다.
- 권한 승인 화면이 나타남: 배포 계정이 해당 Spreadsheet를 열 수 있는지 확인하고 권한을 승인합니다.
- 캐릭터가 보이지 않음: `npm run build:assets` 후 `2026-07-17-CharacterAsset.html`이 생성되었는지 확인하고 다시 push·재배포합니다.
