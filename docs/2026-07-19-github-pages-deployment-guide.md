# 2026-07-19 GitHub Pages 배포 안내

## 구성

- 가족 접속 화면: GitHub Pages
- 데이터 API: Google Apps Script JSONP
- 데이터 저장소: 기존 Google Spreadsheet
- 공개 저장소: `siwoo-pocket-money`

이 구성은 로그인과 PIN이 없다. GitHub 소스와 API 주소가 공개되며 API 주소를 아는 사람은 거래를 변경할 수 있다.

## Apps Script API 재배포

```powershell
pnpm exec clasp push --force
pnpm exec clasp deploy -i AKfycbwcvDaJPlVR1Lzp8j8Lx6WHl1MYZBmvN8P1vzCj0YC-V8yQiqGb0a3S7-uXRQ8hMLwvYQ -d 2026-07-19-github-pages-api
```

공개 조회 확인 주소:

```text
https://script.google.com/macros/s/AKfycbwcvDaJPlVR1Lzp8j8Lx6WHl1MYZBmvN8P1vzCj0YC-V8yQiqGb0a3S7-uXRQ8hMLwvYQ/exec?action=list&callback=testCallback
```

정상 응답은 `testCallback({"ok":true,"data":...});` 형태다.

## GitHub Pages 게시

1. GitHub에 공개 저장소 `siwoo-pocket-money`를 만든다.
2. 개발 소스와 테스트는 기본 브랜치에 push한다.
3. `site` 폴더의 내용만 `gh-pages` 브랜치 루트에 게시한다.
4. 저장소 `Settings → Pages`에서 `Deploy from a branch`를 선택한다.
5. 브랜치는 `gh-pages`, 폴더는 `/(root)`로 지정한다.
6. `https://<GitHub사용자명>.github.io/siwoo-pocket-money/`가 생성될 때까지 기다린다.

## 변경 후 재배포

- Apps Script 서버 변경: clasp push 후 같은 배포 ID로 새 버전 배포
- 화면 변경: 기본 브랜치와 `gh-pages` 브랜치에 각각 push
- 캐시가 남으면 Pages URL에 `?v=날짜`를 붙여 확인

## 실제 검증

1. 비로그인 또는 미성년자 기기에서 GitHub Pages URL을 연다.
2. 가족 캐릭터와 현재 잔액이 표시되는지 확인한다.
3. 테스트 수입 10,000원을 저장하고 잔액 증가를 확인한다.
4. 테스트 지출 2,500원을 저장하고 잔액 감소를 확인한다.
5. 두 거래를 수정한 뒤 삭제한다.
6. 잔액이 검증 시작 전 값으로 복구되는지 확인한다.
7. Spreadsheet에서 테스트 행이 제거됐는지 확인한다.
