# 트라이솔 온라인 (TRISOL ONLINE)

세 세력이 볕돌과 탑을 두고 싸우는 3D 온라인게임입니다. 설치 없이 브라우저에서 열립니다.

바로 하기: https://trisol-online.vercel.app

- `public/` 게임 전체. 빌드 과정 없이 그대로 올리면 됩니다.
- `vercel.json` Vercel 배포 설정
- `relay/` 여러 사람이 함께 하는 서버(Cloudflare Workers). 사이트와 따로 올립니다. 폴더 안에서 `npm i && npx wrangler deploy`를 실행하면 다시 올라갑니다.

서버가 멈추거나 닿지 않아도 게임은 AI 전사들과 혼자 이어집니다.

함께 쓴 것: [three.js](https://threejs.org)(MIT), [갈무리 글꼴](https://github.com/quiple/galmuri)(OFL). 원문은 `public/vendor/licenses.txt`에 있습니다.

그 밖의 코드, 그림, 소리는 라이선스를 정하지 않았으며 모든 권리는 제작자에게 있습니다.
