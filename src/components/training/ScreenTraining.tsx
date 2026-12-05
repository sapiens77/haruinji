"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CardSortTrainer } from "@/components/training/CardSortTrainer";
import { StroopTrainer } from "@/components/training/StroopTrainer";
import { ConnectOrderGame } from "@/components/training/games/ConnectOrderGame";
import { GAMES, type GameId } from "@/components/training/games/catalog";
import { GameSelect } from "@/components/training/games/GameSelect";
import { NumberGame } from "@/components/training/games/NumberGame";
import { OrientationGame } from "@/components/training/games/OrientationGame";
import { RecallBoardGame } from "@/components/training/games/RecallBoardGame";
import { StoryCardGame } from "@/components/training/games/StoryCardGame";
import { WordPairGame } from "@/components/training/games/WordPairGame";
import { WordSearchGame } from "@/components/training/games/WordSearchGame";
import {
  COGNITIVE_DOMAINS,
  DOMAIN_LABELS,
  getQuizzesByDomainAndDifficulty,
  type CognitiveDomain,
  type CognitiveQuiz,
} from "@/lib/cognitiveBank";

type Props = { onClose: () => void };

function isDomain(id: GameId): id is CognitiveDomain {
  return (COGNITIVE_DOMAINS as ReadonlyArray<GameId>).includes(id);
}

function domainGame(id: CognitiveDomain, quizzes: CognitiveQuiz[], onExit: () => void): ReactNode {
  const props = { quizzes, onExit };
  switch (id) {
    case "orientation":
      return <OrientationGame {...props} />;
    case "selectiveAttention":
      return <WordSearchGame {...props} />;
    case "memoryEncoding":
      return <RecallBoardGame mode="immediate" {...props} />;
    case "numberConcepts":
      return <NumberGame {...props} />;
    case "semanticAssociation":
      return <WordPairGame {...props} />;
    case "attentionSwitching":
      return <ConnectOrderGame {...props} />;
    case "delayedRecall":
      return <RecallBoardGame mode="delayed" {...props} />;
    case "selfExpression":
      return <StoryCardGame {...props} />;
  }
}

// 화면 훈련의 캐비닛과 게임 연결. 게임 안의 규칙과 저장은 각 게임 파일이 맡는다.
export function ScreenTraining({ onClose }: Props) {
  const [senior, setSenior] = useState(true);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState<GameId | null>(null);
  const quizzes = useMemo(
    () => (playing && isDomain(playing) ? getQuizzesByDomainAndDifficulty(playing, "easy") : []),
    [playing],
  );
  const exit = () => setPlaying(null);

  let stage: ReactNode;
  if (playing === "stroop") {
    stage = <StroopTrainer senior={senior} onSeniorChange={setSenior} onBack={exit} />;
  } else if (playing === "cards") {
    stage = <CardSortTrainer senior={senior} onBack={exit} />;
  } else if (playing && isDomain(playing)) {
    stage = (
      <div role="region" aria-label={DOMAIN_LABELS[playing]} className="flex h-full min-h-0 flex-col overflow-hidden">
        {domainGame(playing, quizzes, exit)}
      </div>
    );
  } else {
    stage = (
      <GameSelect
        selected={selected}
        onSelect={setSelected}
        onStart={() => setPlaying(GAMES[selected].id)}
        onClose={onClose}
      />
    );
  }

  return <div className="flex h-full min-h-0 flex-col overflow-hidden">{stage}</div>;
}
