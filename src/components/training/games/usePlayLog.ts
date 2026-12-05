import { useState } from "react";
import { createPlayLog, type PracticeTask } from "../../../lib/evaluation";
import { savePracticeSession } from "../../../lib/evaluationStore";

// 놀이 한 판의 시계와 시행을 묶는다. 같은 객체를 렌더마다 돌려주므로 effect 의존성에 넣어도 된다.
// save는 finish가 세션을 내줄 때만 저장한다(한 판에 한 번, StrictMode에서도 중복 저장 없음).
export function usePlayLog(task: PracticeTask) {
  const [log] = useState(() => {
    const play = createPlayLog(task);
    return {
      ...play,
      save(completed: boolean, score: number) {
        const session = play.finish(completed, score);
        if (session) savePracticeSession(session);
      },
    };
  });
  return log;
}
