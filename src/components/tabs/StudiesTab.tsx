"use client";

import { useMemo, useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { daysUntil, formatShortDate, todayKey, uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { extractTakeaways, generateFlashcards } from "@/lib/study";
import type { Flashcard } from "@/lib/types";
import { Card, GhostButton, GoldButton, PrimaryButton, SectionTitle } from "../ui";

export function StudiesTab() {
  const { state, setState } = usePhilia();
  const lang = state.lang;
  const [courseName, setCourseName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [activeId, setActiveId] = useState(state.courses[0]?.id ?? "");
  const [takeaways, setTakeaways] = useState<string[]>([]);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");
  const [editingCard, setEditingCard] = useState<string | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizReveal, setQuizReveal] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizOn, setQuizOn] = useState(false);
  const [quizDeck, setQuizDeck] = useState<Flashcard[]>([]);

  const active = state.courses.find((course) => course.id === activeId) ?? state.courses[0];
  const cards = useMemo(
    () => state.flashcards.filter((card) => card.courseId === active?.id),
    [state.flashcards, active?.id],
  );
  const lastScore = state.quizScores.filter((score) => score.courseId === active?.id).at(-1);

  function updateCourseNotes(notes: string) {
    if (!active) return;
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((course) =>
        course.id === active.id ? { ...course, notes } : course,
      ),
    }));
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <h1 className="serif text-[2.1rem]">{t(lang, "studies")}</h1>

      <Card>
        <SectionTitle>{t(lang, "courses")}</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            className="field col-span-2"
            value={courseName}
            onChange={(e) => setCourseName(e.target.value)}
            placeholder={t(lang, "courseName")}
          />
          <label className="col-span-2 text-sm text-muted">
            {t(lang, "examDate")}
            <input
              className="field mt-1"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
          </label>
        </div>
        <PrimaryButton
          className="mt-3 w-full"
          onClick={() => {
            if (!courseName.trim()) return;
            const id = uid("crs");
            setState((prev) => ({
              ...prev,
              courses: [
                ...prev.courses,
                { id, name: courseName.trim(), examDate, notes: "" },
              ],
            }));
            setActiveId(id);
            setCourseName("");
            setExamDate("");
          }}
        >
          {t(lang, "addCourse")}
        </PrimaryButton>
        {state.courses.length === 0 && (
          <p className="mt-3 text-sm text-muted">{t(lang, "noCourses")}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {state.courses.map((course) => (
            <button
              key={course.id}
              className={`chip text-sm ${active?.id === course.id ? "chip-active" : ""}`}
              onClick={() => {
                setActiveId(course.id);
                setTakeaways([]);
                setQuizOn(false);
              }}
            >
              {course.name}
              {course.examDate
                ? ` · ${daysUntil(course.examDate) >= 0 ? `${daysUntil(course.examDate)}j` : formatShortDate(course.examDate, lang)}`
                : ""}
            </button>
          ))}
        </div>
      </Card>

      {active && (
        <>
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <SectionTitle>{active.name}</SectionTitle>
                {active.examDate && (
                  <p className="mt-1 text-sm text-muted">
                    {t(lang, "examDate")} · {formatShortDate(active.examDate, lang)} ·{" "}
                    {daysUntil(active.examDate) >= 0
                      ? t(lang, "countdownIn", { n: daysUntil(active.examDate) })
                      : t(lang, "countdownPast")}
                  </p>
                )}
              </div>
              <button
                className="btn btn-ghost min-h-10 px-3 text-sm"
                onClick={() => {
                  setState((prev) => ({
                    ...prev,
                    courses: prev.courses.filter((course) => course.id !== active.id),
                    flashcards: prev.flashcards.filter((card) => card.courseId !== active.id),
                  }));
                  setActiveId("");
                }}
              >
                {t(lang, "delete")}
              </button>
            </div>
            <textarea
              className="field mt-3"
              value={active.notes}
              onChange={(e) => updateCourseNotes(e.target.value)}
              placeholder={t(lang, "notesPlaceholder")}
            />
            <GoldButton
              className="mt-3 w-full"
              onClick={() => {
                const generated = generateFlashcards(active.notes, active.id, lang);
                setTakeaways(extractTakeaways(active.notes));
                setState((prev) => ({
                  ...prev,
                  flashcards: [
                    ...prev.flashcards.filter((card) => card.courseId !== active.id),
                    ...generated,
                  ],
                }));
              }}
            >
              {t(lang, "makeCards")}
            </GoldButton>
            {takeaways.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 font-semibold">{t(lang, "takeaways")}</p>
                <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                  {takeaways.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card>
            <SectionTitle>{t(lang, "flashcards")}</SectionTitle>
            <div className="mt-3 space-y-2">
              <input
                className="field"
                value={cardFront}
                onChange={(e) => setCardFront(e.target.value)}
                placeholder={t(lang, "front")}
              />
              <input
                className="field"
                value={cardBack}
                onChange={(e) => setCardBack(e.target.value)}
                placeholder={t(lang, "back")}
              />
              <GhostButton
                className="w-full"
                onClick={() => {
                  if (!cardFront.trim() || !cardBack.trim()) return;
                  if (editingCard) {
                    setState((prev) => ({
                      ...prev,
                      flashcards: prev.flashcards.map((card) =>
                        card.id === editingCard
                          ? { ...card, front: cardFront.trim(), back: cardBack.trim() }
                          : card,
                      ),
                    }));
                    setEditingCard(null);
                  } else {
                    setState((prev) => ({
                      ...prev,
                      flashcards: [
                        ...prev.flashcards,
                        {
                          id: uid("card"),
                          courseId: active.id,
                          front: cardFront.trim(),
                          back: cardBack.trim(),
                          kind: "qa",
                        },
                      ],
                    }));
                  }
                  setCardFront("");
                  setCardBack("");
                }}
              >
                {editingCard ? t(lang, "save") : t(lang, "addCard")}
              </GhostButton>
            </div>
            {cards.length === 0 && <p className="mt-3 text-sm text-muted">{t(lang, "noCards")}</p>}
            <div className="mt-4 space-y-3">
              {cards.map((card) => (
                <div key={card.id}>
                  <button
                    className="flip-card w-full text-left"
                    onClick={() =>
                      setFlipped((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                    }
                  >
                    <div className={`flip-inner ${flipped[card.id] ? "flipped" : ""}`}>
                      <div className="flip-face flex-col gap-2">
                        <span>{card.front}</span>
                        <span className="text-xs text-muted">{t(lang, "flip")}</span>
                      </div>
                      <div className="flip-face flip-back">{card.back}</div>
                    </div>
                  </button>
                  <div className="mt-2 flex gap-2">
                    <GhostButton
                      className="flex-1"
                      onClick={() => {
                        setEditingCard(card.id);
                        setCardFront(card.front);
                        setCardBack(card.back);
                      }}
                    >
                      {t(lang, "edit")}
                    </GhostButton>
                    <GhostButton
                      className="flex-1"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          flashcards: prev.flashcards.filter((item) => item.id !== card.id),
                        }))
                      }
                    >
                      {t(lang, "delete")}
                    </GhostButton>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle>{t(lang, "quiz")}</SectionTitle>
            {lastScore && (
              <p className="mt-2 text-sm text-muted">
                {t(lang, "score")} : {lastScore.score} / {lastScore.total}
              </p>
            )}
            {!quizOn ? (
              <PrimaryButton
                className="mt-3 w-full"
                disabled={cards.length === 0}
                onClick={() => {
                  const deck = [...cards].sort(() => Math.random() - 0.5).slice(0, 6);
                  setQuizDeck(deck);
                  setQuizIndex(0);
                  setQuizScore(0);
                  setQuizReveal(false);
                  setQuizOn(true);
                }}
              >
                {t(lang, "startQuiz")}
              </PrimaryButton>
            ) : quizIndex >= quizDeck.length ? (
              <div className="mt-3">
                <p className="serif text-2xl">
                  {quizScore} / {quizDeck.length}
                </p>
                <GhostButton className="mt-3 w-full" onClick={() => setQuizOn(false)}>
                  {t(lang, "done")}
                </GhostButton>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-sm text-muted">
                  {t(lang, "cardOf", { n: quizIndex + 1, total: quizDeck.length })}
                </p>
                <p className="serif mt-2 text-2xl leading-snug">{quizDeck[quizIndex]?.front}</p>
                {quizReveal && (
                  <p className="mt-3 rounded-2xl bg-[var(--gold-soft)] p-3">{quizDeck[quizIndex]?.back}</p>
                )}
                {!quizReveal ? (
                  <GoldButton className="mt-4 w-full" onClick={() => setQuizReveal(true)}>
                    {t(lang, "reveal")}
                  </GoldButton>
                ) : (
                  <div className="mt-4 flex gap-2">
                    <GhostButton
                      className="flex-1"
                      onClick={() => {
                        const nextIndex = quizIndex + 1;
                        setQuizIndex(nextIndex);
                        setQuizReveal(false);
                        if (nextIndex >= quizDeck.length) {
                          setState((prev) => ({
                            ...prev,
                            quizScores: [
                              ...prev.quizScores,
                              {
                                id: uid("quiz"),
                                courseId: active.id,
                                score: quizScore,
                                total: quizDeck.length,
                                at: todayKey(),
                              },
                            ],
                          }));
                        }
                      }}
                    >
                      {t(lang, "missed")}
                    </GhostButton>
                    <PrimaryButton
                      className="flex-1"
                      onClick={() => {
                        const nextScore = quizScore + 1;
                        const nextIndex = quizIndex + 1;
                        setQuizScore(nextScore);
                        setQuizIndex(nextIndex);
                        setQuizReveal(false);
                        if (nextIndex >= quizDeck.length) {
                          setState((prev) => ({
                            ...prev,
                            quizScores: [
                              ...prev.quizScores,
                              {
                                id: uid("quiz"),
                                courseId: active.id,
                                score: nextScore,
                                total: quizDeck.length,
                                at: todayKey(),
                              },
                            ],
                          }));
                        }
                      }}
                    >
                      {t(lang, "knew")}
                    </PrimaryButton>
                  </div>
                )}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
