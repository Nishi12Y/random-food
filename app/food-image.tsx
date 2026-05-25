"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import styles from "./page.module.css";

// ============================================================
// 型定義
// ============================================================
interface FoodData {
//   name: string;
  image: string;
//   tags: string[];
}

interface HistoryItem extends FoodData {
  id: number;
}

// ============================================================
// スパークルエフェクト用ユーティリティ
// ============================================================
const SPARKLE_COLORS = [
  "#f0997b",
  "#fac775",
  "#9fe1cb",
  "#d4537e",
  "#378add",
  "#97c459",
];

interface Sparkle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
  delay: number;
}

function generateSparkles(originX: number, originY: number): Sparkle[] {
  return Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * 360;
    const dist = 80 + Math.random() * 80;
    return {
      id: Date.now() + i,
      x: originX,
      y: originY,
      tx: Math.cos((angle * Math.PI) / 180) * dist,
      ty: Math.sin((angle * Math.PI) / 180) * dist,
      color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
      delay: Math.random() * 0.1,
    };
  });
}

// ============================================================
async function fetchRandomFood(): Promise<FoodData> {
  const endpoint =
    process.env.NEXT_PUBLIC_RANDOM_FOOD_API_URL ?? "/api/random-food";
    console.log("Fetching random food from: %s", endpoint);
  const res = await fetch(endpoint, { cache: "no-store" });

  if (!res.ok) {
    throw new Error(`Failed to fetch random food: ${res.status}`);
  }

  const data = (await res.json()) as Partial<FoodData>;

  if (
    typeof data.image !== "string"
  ) {
    throw new Error("Invalid random food API response");
  }

  return {
    image: data.image
  };
}
// ============================================================

// ============================================================
// サブコンポーネント
// ============================================================

function SparkleLayer({ sparkles }: { sparkles: Sparkle[] }) {
  return (
    <>
      {sparkles.map((s) => (
        <span
          key={s.id}
          className={styles.sparkle}
          style={{
            left: s.x,
            top: s.y,
            background: s.color,
            animationDelay: `${s.delay}s`,
            ["--tx" as string]: `${s.tx}px`,
            ["--ty" as string]: `${s.ty}px`,
          }}
        />
      ))}
    </>
  );
}

function HistoryThumbnails({ items }: { items: HistoryItem[] }) {
  const empties = Math.max(0, 3 - items.length);

  return (
    <div className={styles.historySection}>
      <p className={styles.historyLabel}>最近の料理</p>
      <div className={styles.historyRow}>
        {items.map((item) => (
          <div key={item.id} className={styles.historyThumb}>
            <img
              src={item.image}
              alt="history food"
              width={42}
              height={42}
              className={styles.historyThumbImg}
            />
          </div>
        ))}
        {Array.from({ length: empties }).map((_, i) => (
          <div key={`empty-${i}`} className={styles.historyThumb}>
            <i
              className={`ti ti-photo ${styles.historyThumbIcon}`}
              aria-hidden="true"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// メインページ
// ============================================================
export function FoodImage() {
  const [food, setFood] = useState<FoodData | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  const [animState, setAnimState] = useState<"idle" | "spinOut" | "bounceIn">(
    "idle"
  );
  const [isLoading, setIsLoading] = useState(false);

  // ボタン押下で実行される関数   
  const roll = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);

    // スピンアウト
    setAnimState("spinOut");

    const [newFood] = await Promise.all([
      fetchRandomFood(),
      new Promise((r) => setTimeout(r, 300)),
    ]);

    console.log("Fetched food: %o", newFood);

    setFood(newFood);
    setAnimState("bounceIn");

    // 履歴に追加（最大5件）
    setHistory((prev) =>
      [{ ...newFood, id: Date.now() }, ...prev].slice(0, 5)
    );

    // スパークル（ステージ中央から）
    setSparkles(generateSparkles(160, 160));
    setTimeout(() => setSparkles([]), 900);

    setTimeout(() => {
      setAnimState("idle");
      setIsLoading(false);
    }, 550);
  }, [isLoading]);

  // image-stage のクラスを動的に組み立て
  const stageClass = [
    styles.imageStage,
    animState === "spinOut" ? styles.spinOut : "",
    animState === "bounceIn" ? styles.bounceIn : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className={styles.appWrap}>
      {/* スパークル */}
      <SparkleLayer sparkles={sparkles} />

      {/* ヘッダー */}
      <h1 className={styles.title}> 今日の一品</h1>
      <p className={styles.subtitle}>
        ボタンを押して、ランダムな料理を発見しよう
      </p>

      {/* メイン画像エリア */}
      <div className={stageClass}>
        {food ? (
          <img
            src={food.image}
            alt="food"
            width={320}
            height={320}
            className={styles.foodImg}
          />
        ) : (
          <div className={styles.placeholder}>
            <i
              className={`ti ti-salad ${styles.placeholderIcon}`}
              aria-hidden="true"
            />
            <p className={styles.placeholderText}>料理がここに表示されます</p>
          </div>
        )}
      </div>

      {/* 料理名 */}

      {/* シャッフルボタン */}
      <button
        className={`${styles.btnMain} ${isLoading ? styles.loading : ""}`}
        onClick={roll}
        aria-label="料理をシャッフル"
      >
        <i
          className={`ti ${isLoading ? "ti-refresh" : "ti-dice-5"} ${styles.btnIcon} ${isLoading ? styles.spinning : ""}`}
          aria-hidden="true"
        />
        料理をシャッフル！
      </button>

      {/* タグ */}
      {/* {food && (
        <div className={styles.tagRow}>
          {food.tags.map((tag, i) => (
            <span
              key={tag}
              className={styles.tag}
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )} */}

      {/* 履歴サムネイル */}
      <HistoryThumbnails items={history} />
    </main>
  );
}
