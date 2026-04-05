import { useState, useMemo } from "react";

const SETUPS = [
  // ═══════════════════════════════════════════════
  // PRE-MARKET / OVERNIGHT CONTEXT (07:00–09:00 CET)
  // ═══════════════════════════════════════════════
  {
    id: 1, name: "Overnight Inventory Imbalance",
    time: "pre-market", window: "07:00–09:00",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "60–65%", rr: "1.5:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "Overnight session leaves net long or net short inventory. The cash open tends to correct this imbalance in the first 15–30 min. Net long overnight → expect early sell rotation. Net short → expect early buy rotation.",
    parameters: "Determine overnight range relative to prior day's value area. Identify if price is above/below VPOC. Check Globex volume profile for single-sided positioning.",
    conditions: "Clear directional bias in overnight session. Price away from value (prior day VA). Low volume at extremes suggesting weak hands.",
    confluences: "Overnight VPOC location, prior day VAH/VAL, opening price vs overnight range, cumulative delta direction overnight.",
    stopPlacement: "Beyond overnight high/low depending on direction.",
    management: "Target prior day VPOC or VA center. Scale out at halfway point."
  },
  {
    id: 2, name: "Gap Assessment Trade",
    time: "pre-market", window: "07:00–09:00",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Assess the gap between prior day close and current pre-market price. Gaps into value = likely acceptance. Gaps away from value = likely rejection/fill. Set bias before the open based on gap type.",
    parameters: "Gap size relative to ATR. Gap location vs prior day VA. Whether gap is into new territory or revisiting old levels.",
    conditions: "Measurable gap present (>0.3% for indices). Pre-market volume confirms or denies gap direction.",
    confluences: "Prior day close, prior day VAH/VAL, weekly VPOC, gap statistics for instrument.",
    stopPlacement: "Beyond pre-market high/low.",
    management: "If gap fill trade: target 50% fill first, then full fill. If gap continuation: trail using opening range."
  },

  // ═══════════════════════════════════════════════
  // EU CASH OPEN (09:00–09:15 CET)
  // ═══════════════════════════════════════════════
  {
    id: 3, name: "Opening Drive (OD)",
    time: "eu-open", window: "09:00–09:15",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "65–70%", rr: "2:1+", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "Strong directional move from the open with conviction volume. Price moves aggressively in one direction without meaningful pullback in the first 5–10 minutes. Signals a potential trend day.",
    parameters: "First 5-min candle > 1.5x average 5-min range. Volume spike > 2x average. No wick reversal in first bar. Consecutive same-direction bars.",
    conditions: "Clear overnight bias confirmed. Gap in trend direction. No major resistance/support immediately ahead. News catalyst or strong sector flow.",
    confluences: "Overnight inventory direction, gap direction, prior day trend, pre-market momentum, sector correlation (US futures alignment).",
    stopPlacement: "Below the first 5-min bar low (for longs) or above high (for shorts).",
    management: "Hold for Initial Balance completion. Trail using 5-min swing lows/highs. First target = 1x opening range extension."
  },
  {
    id: 4, name: "Opening Range Breakout (ORB)",
    time: "eu-open", window: "09:00–09:15",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Price forms a defined range in the first 5–15 minutes, then breaks out with volume. The breakout direction often sets the tone for the next 1–2 hours.",
    parameters: "Opening range defined by first 5 or 15 min high/low. Breakout = close above/below OR with volume surge. OR width < average (tight range = better breakout).",
    conditions: "Defined consolidation in first minutes. Volume contraction during range, expansion on break. No major level directly at breakout point.",
    confluences: "VWAP slope confirming direction, overnight high/low alignment, prior day close, cumulative delta shift on break.",
    stopPlacement: "Opposite side of opening range or midpoint of OR.",
    management: "First target = 1x OR width. Second target = 1.5–2x OR width. Move stop to breakeven at 1x target."
  },
  {
    id: 5, name: "Opening Range Trap / False Break (OR Trap)",
    time: "eu-open", window: "09:00–09:15",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "60–65%", rr: "2.5:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "Price breaks one side of the opening range, traps breakout traders, then reverses through the opposite side. Classic stop-hunt / Wyckoff spring-upthrust pattern at the open.",
    parameters: "False breakout = price pokes beyond OR by 1–3 ticks then reverses within 1–3 bars. Volume spike on the false break followed by reversal candle. Wicks/tails visible.",
    conditions: "Opening range near a key level (PDH/PDL/VA edge). Divergent delta on the false break. Quick rejection (< 3 min beyond OR).",
    confluences: "Key level at OR edge, delta divergence, Wyckoff spring/upthrust pattern, overnight extreme test.",
    stopPlacement: "Beyond the false breakout high/low (the trap extreme).",
    management: "Target opposite OR edge first, then 1x OR extension beyond. Aggressive: hold for trend."
  },
  {
    id: 6, name: "Gap and Go",
    time: "eu-open", window: "09:00–09:15",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1+", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Market gaps up/down and continues in gap direction without filling. Usually occurs with strong catalyst or trend continuation. First pullback after initial move is the entry.",
    parameters: "Gap > 0.3% from prior close. First 5 min confirms gap direction (no fill attempt). Pullback to VWAP or 5-min EMA holds.",
    conditions: "Strong overnight catalyst. Gap into new territory (not into old range). Volume confirms conviction. No major resistance in gap direction within 1x ATR.",
    confluences: "Sector/index correlation confirming, overnight trend, weekly trend alignment, VWAP as dynamic support/resistance.",
    stopPlacement: "Below pullback low (longs) or above pullback high (shorts). Alternatively below VWAP.",
    management: "Trail with 5-min highs/lows. Target prior swing levels or measured move."
  },
  {
    id: 7, name: "Gap Fill / Gap Fade",
    time: "eu-open", window: "09:00–09:15",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium",
    type: "base-hit",
    bias: "Both",
    description: "Market gaps but shows early signs of rejection. Gap fills back toward prior day close. Most common when gap is into value (prior day VA) or against the prevailing trend.",
    parameters: "Gap into prior day value area. Weak first bar (small body, long wick against gap direction). No volume follow-through in gap direction.",
    conditions: "Gap against the multi-day trend. Gap into prior value area. Overnight range was narrow (low conviction). No fresh catalyst.",
    confluences: "Prior day VPOC as magnet, VWAP rejection, delta divergence at open, mean reversion statistics for instrument.",
    stopPlacement: "Beyond the gap extreme (pre-market high/low).",
    management: "Target prior day close for full fill. Partial at 50% fill. Watch for stall at VWAP."
  },
  {
    id: 8, name: "Open Auction Reversal",
    time: "eu-open", window: "09:00–09:15",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "The first 2–3 minutes auction aggressively in one direction (often a stop hunt), then reverse sharply. Different from OR Trap in that there's no defined range — it's an immediate directional fake followed by reversal.",
    parameters: "Sharp move in first 1–3 min (>0.5x ATR). Immediate reversal candle. Volume climax on the reversal bar. Price reclaims the open price.",
    conditions: "Overnight extremes being tested. Key level sitting at the open price. Divergent order flow (aggressive selling into buying, or vice versa).",
    confluences: "PDH/PDL at open, Wyckoff spring/upthrust, footprint divergence, trapped traders visible on tape.",
    stopPlacement: "Beyond the auction extreme.",
    management: "Target VWAP, then IB range expansion. Quick setup — if it doesn't work within 10 min, exit."
  },
  {
    id: 9, name: "Wyckoff Spring at Open",
    time: "eu-open", window: "09:00–09:15",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "65–70%", rr: "3:1", probability: "High when confirmed",
    type: "base-hit",
    bias: "Long",
    description: "Price dips below a key support level (PDL, overnight low, prior swing low) on the open, finds no follow-through selling, and reverses sharply back above. Classic Wyckoff spring — the dip below support is the final shakeout.",
    parameters: "Break below support by 2–5 ticks. Volume spike on the break followed by absorption (buyers stepping in). Quick reclaim above broken level within 1–5 bars. Decreasing sell delta on the dip.",
    conditions: "Prior accumulation structure visible (range/consolidation above support). Volume declining into the support test. Key level alignment (PDL, weekly low, demand zone).",
    confluences: "Wyckoff accumulation schematic, delta shift positive, footprint absorption, higher timeframe demand zone.",
    stopPlacement: "2–3 ticks below spring low.",
    management: "Target top of prior range, then measured move. Trail aggressively — springs that work should not revisit the spring low."
  },
  {
    id: 10, name: "Wyckoff Upthrust at Open",
    time: "eu-open", window: "09:00–09:15",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "65–70%", rr: "3:1", probability: "High when confirmed",
    type: "base-hit",
    bias: "Short",
    description: "Mirror of spring. Price spikes above resistance (PDH, overnight high, prior swing high) on the open, finds no follow-through buying, reverses below. The spike above is the final shakeout of shorts / trap of breakout longs.",
    parameters: "Break above resistance by 2–5 ticks. Volume spike then immediate rejection. Quick return below broken level. Increasing sell delta on rejection.",
    conditions: "Prior distribution structure visible. Volume declining into the resistance test. Key level alignment (PDH, weekly high, supply zone).",
    confluences: "Wyckoff distribution schematic, delta shift negative, footprint selling absorption, higher timeframe supply zone.",
    stopPlacement: "2–3 ticks above upthrust high.",
    management: "Target bottom of prior range. Trail aggressively."
  },

  // ═══════════════════════════════════════════════
  // POST-OPEN / INITIAL BALANCE (09:15–10:00 CET)
  // ═══════════════════════════════════════════════
  {
    id: 11, name: "Initial Balance Breakout (IB Break)",
    time: "post-open", window: "09:15–10:00",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Price breaks above/below the first 30 or 60 minute range (Initial Balance). Statistically, the IB break direction holds ~60% of the time. Narrow IB = higher probability of range extension.",
    parameters: "IB defined by first 30 or 60 min high/low. Break = close beyond IB with volume. IB width: narrow (<50% of average daily range) = better. Break should occur with delta confirmation.",
    conditions: "IB narrower than average. One-sided volume profile during IB (not balanced). Clear value area developing on one side. Trend day context from overnight.",
    confluences: "VWAP slope, overnight bias, IB width percentile, prior day VA alignment, 80% rule if opening in value.",
    stopPlacement: "IB midpoint or opposite IB edge depending on risk tolerance.",
    management: "Target 1x IB extension. If trend day, hold for 1.5–2x. Use IB midpoint as trailing reference."
  },
  {
    id: 12, name: "Initial Balance Failure (IB Fade)",
    time: "post-open", window: "09:15–10:00",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "base-hit",
    bias: "Both",
    description: "Price breaks the IB but fails to hold. The failed breakout traps directional traders and reverses back through the IB toward the opposite edge. Often signals a rotation/balanced day.",
    parameters: "Price breaks IB, holds beyond for < 15 min, then reverses back inside. Low volume on break attempt. Delta divergence at IB extreme. Quick rejection bar.",
    conditions: "Wide IB (>60% of average range). Break into obvious supply/demand zone. Divergent delta. Low conviction volume on break. Balanced/rotational overnight session.",
    confluences: "Key level just beyond IB edge, poor excess (no tail), delta divergence, time-of-day statistics favoring rotation.",
    stopPlacement: "Beyond the failed break extreme.",
    management: "Target opposite IB edge. Partial at IB midpoint/VWAP."
  },
  {
    id: 13, name: "First Pullback After Opening Drive",
    time: "post-open", window: "09:15–10:00",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "65–70%", rr: "2:1+", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "After a strong opening drive, the first pullback to a support level (VWAP, prior bar low, EMA) offers a high-probability continuation entry. The pullback should be shallow and orderly.",
    parameters: "Opening drive confirmed (strong first 15 min). Pullback < 50% of initial move. Pullback on declining volume. Hold above VWAP (longs) or below VWAP (shorts).",
    conditions: "Clear opening drive established. Pullback orderly (not V-shaped panic). Volume dries up on pullback. No major level in the way of continuation.",
    confluences: "VWAP hold, 9/21 EMA on 5-min, Fibonacci 38.2–50% of opening move, delta staying positive/negative during pullback.",
    stopPlacement: "Below pullback low (longs). Beyond VWAP if VWAP is the reference.",
    management: "Target = equal leg move from pullback. Trail with 5-min structure."
  },
  {
    id: 14, name: "Failed Auction",
    time: "post-open", window: "09:15–10:00",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Both",
    description: "Market auctions to one side but finds no responsive participants (no new buyers at highs or sellers at lows). The lack of interest causes a reversal as the market searches for the other side's liquidity.",
    parameters: "Single prints or low-volume nodes at extreme. No responsive buying/selling at the auction extreme. Quick reversal after 2–3 attempts. Profile shows thin/poor high or low.",
    conditions: "Extreme reached on declining momentum. Time at extreme is brief. Order flow shows passive participants absorbing, not aggressive ones driving.",
    confluences: "Poor high/low on profile, single prints, delta divergence, VPOC migrating away from extreme.",
    stopPlacement: "Beyond the failed auction extreme.",
    management: "Target VPOC or opposite value area edge."
  },
  {
    id: 15, name: "Single Print Fill",
    time: "post-open", window: "09:15–10:00",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "70–75%", rr: "1:1 to 1.5:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "Single prints (prices traded at only one time period) act as magnets. Price tends to return to fill single prints because they represent poor/incomplete auctions. When price revisits, the single prints get filled.",
    parameters: "Identify single prints on TPO/Market Profile chart. Gap between TPO columns. Price approaching single print area. Target = complete fill of single prints.",
    conditions: "Single prints clearly visible on profile. Price approaching from the correct side. No stronger level blocking the path. Time to fill before end of session.",
    confluences: "Poor structure needing repair, volume profile low-volume node at single prints, mean reversion tendency.",
    stopPlacement: "Beyond the swing that initiated the move toward single prints.",
    management: "Target the complete fill. High win rate but limited reward — take profits at fill."
  },
  {
    id: 16, name: "Excess High/Low Reversal",
    time: "post-open", window: "09:15–10:00",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Both",
    description: "Price reaches an extreme with excess (long tail/wick, climactic volume) signaling aggressive responsive participants defending the level. The excess acts as a strong rejection and reversal point.",
    parameters: "Long tail/wick at extreme (>50% of bar range). Volume climax at the extreme. Delta shift at extreme. Multiple timeframe confluence at level.",
    conditions: "Key level at extreme. Climactic volume followed by volume decline. Aggressive absorption visible on tape/footprint.",
    confluences: "Prior swing high/low, PDH/PDL, weekly level, Fibonacci extension, volume profile HVN edge.",
    stopPlacement: "Beyond the excess tail.",
    management: "Target VPOC or value area center. Excess tails are strong — hold with conviction."
  },
  {
    id: 17, name: "Double Top/Bottom at IB Extreme",
    time: "post-open", window: "09:15–10:00",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Price tests the IB high/low twice and fails both times. The double rejection confirms the level as strong resistance/support. The second failure is the entry.",
    parameters: "Two tests of IB extreme within 30 min. Second test on lower volume. Failure to make new high/low on second test (lower high / higher low ideal). Reversal bar on second test.",
    conditions: "IB extreme aligns with key level. Second test shows divergent momentum/delta. Volume declining on second approach.",
    confluences: "RSI/momentum divergence, delta divergence, key level alignment, time-weighted VWAP slope against.",
    stopPlacement: "Beyond the double top/bottom.",
    management: "Target IB midpoint first, then opposite IB edge."
  },
  {
    id: 18, name: "Open-Test-Drive (OTD)",
    time: "post-open", window: "09:15–10:00",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Price opens, moves one direction briefly (the test), then reverses and drives the opposite way for the session. The test is a brief probe that sets the session low/high, then the drive establishes the trend.",
    parameters: "Initial move lasts 5–15 min, covers < 30% of expected daily range. Reversal is sharp and decisive. Drive direction aligns with bigger picture bias. Test creates a swing point that holds all session.",
    conditions: "Test direction is counter-trend (against overnight/multi-day bias). Test into known support/resistance that holds. Volume confirms the drive direction.",
    confluences: "Overnight bias, prior day close, VWAP cross in drive direction, sector correlation.",
    stopPlacement: "Beyond the test extreme.",
    management: "Hold for the drive — these can run all session. Trail with 15-min swing structure."
  },

  // ═══════════════════════════════════════════════
  // MID-MORNING TREND (10:00–11:30 CET)
  // ═══════════════════════════════════════════════
  {
    id: 19, name: "Trend Continuation Pullback",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "60–65%", rr: "2:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "After the initial balance period establishes direction, the mid-morning pullback to support (EMA, VWAP, prior swing) offers continuation entry. The most common bread-and-butter setup.",
    parameters: "Established trend from IB period. Pullback 38.2–61.8% of prior leg. Pullback on declining volume. Hold above key moving average or VWAP.",
    conditions: "Clear IB breakout direction established. No major reversal signals. Higher timeframe trend alignment. Pullback is orderly, not panicked.",
    confluences: "VWAP slope, 9/21 EMA on 5-min, prior swing support, Fibonacci retracement, delta staying directional during pullback.",
    stopPlacement: "Below pullback low or below VWAP.",
    management: "Target measured move (equal leg). Trail with EMAs or 5-min swing structure."
  },
  {
    id: 20, name: "VWAP Mean Reversion",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Price extends away from VWAP, then reverts back toward it. VWAP acts as a magnet during rotational/balanced days. Enter when price is > 1.5–2 standard deviations from VWAP.",
    parameters: "Price > 1.5 SD from VWAP. Reversal candle at extension. Declining momentum at extreme. Volume contraction at extreme.",
    conditions: "Non-trend day context (balanced/rotational). No strong catalyst driving one-way flow. Price at VWAP band extreme. Delta divergence at extreme.",
    confluences: "VWAP ±1/2 SD bands, Bollinger Band extreme, RSI overbought/oversold, delta divergence, key level at extension.",
    stopPlacement: "Beyond the extension high/low (beyond 2 SD band).",
    management: "Target VWAP. Partial at ±1 SD. Watch for VWAP as resistance/support on arrival."
  },
  {
    id: 21, name: "Balance Area Breakout",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "2:1+", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Price trades in a defined balance area (range) for 30–60+ min, building a value area. Breakout from this balance area with volume signals a new directional move and value area migration.",
    parameters: "Balance area visible on volume profile (HVN). Breakout with volume surge (>1.5x average). Break beyond the balance HVN edge. Delta confirming direction.",
    conditions: "Clear balance area formed (>30 min). Breakout after volume contraction. No major level immediately beyond the balance. Time of day supports follow-through (not into lunch).",
    confluences: "Volume profile balance break, TPO structure, VWAP slope shift, delta momentum shift.",
    stopPlacement: "Inside the balance area (near the HVN center/VPOC).",
    management: "Target measured move = height of balance area. Trail using new developing VPOC."
  },
  {
    id: 22, name: "Wyckoff Re-accumulation",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2.5:1", probability: "Medium-High",
    type: "standard",
    bias: "Long",
    description: "After an upward move, price consolidates in a range (re-accumulation). Shows Wyckoff characteristics: support holds, tests on declining volume, spring/LPS, then continuation higher.",
    parameters: "Prior uptrend visible. Consolidation range with clear support/resistance. Volume declining during range. Spring or Last Point of Support (LPS) visible. Breakout on volume.",
    conditions: "Higher timeframe uptrend. Range forms after impulsive move up. Volume contracts during range. Support tests show decreasing selling pressure.",
    confluences: "Wyckoff schematic phases, delta analysis at tests, higher timeframe trend, VWAP as floor.",
    stopPlacement: "Below the spring low or LPS.",
    management: "Target measured move from range. Hold for trend continuation."
  },
  {
    id: 23, name: "Wyckoff Re-distribution",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2.5:1", probability: "Medium-High",
    type: "standard",
    bias: "Short",
    description: "Mirror of re-accumulation. After a downward move, price consolidates (re-distribution). Resistance holds, tests on declining volume, upthrust, then continuation lower.",
    parameters: "Prior downtrend visible. Consolidation range. Volume declining. Upthrust or LPSY visible. Breakdown on volume.",
    conditions: "Higher timeframe downtrend. Range after impulsive move down. Volume contracts. Resistance tests show decreasing buying pressure.",
    confluences: "Wyckoff schematic phases, delta at tests, higher timeframe trend, VWAP as ceiling.",
    stopPlacement: "Above the upthrust high or LPSY.",
    management: "Target measured move from range."
  },
  {
    id: 24, name: "Trend Day Continuation (One-Time Framing)",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "70–75%", rr: "3:1+", probability: "High once identified",
    type: "high-value",
    bias: "Both",
    description: "Each 30-min bar makes a higher low (uptrend) or lower high (downtrend) without overlapping the prior bar's range. Signals a strong trend day. Once identified, every pullback is a buy/sell.",
    parameters: "3+ consecutive 30-min bars with one-time framing. VWAP trending one direction. IB broken with conviction. VPOC migrating in trend direction. Value area expanding directionally.",
    conditions: "IB break with follow-through. One-time framing on 30-min. VWAP not crossed after initial break. Range expansion > 1.5x IB. Sustained delta direction.",
    confluences: "IB break, VWAP slope, profile shape (P or b), one-time framing, cumulative delta trending.",
    stopPlacement: "Below prior 30-min bar low (uptrend) or above prior 30-min bar high (downtrend).",
    management: "Hold all day. Add on pullbacks. Trail with 30-min one-time framing structure. These are rare but worth max position."
  },
  {
    id: 25, name: "Poor High/Low Repair",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "60–65%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "A poor high (flat top on profile) or poor low (flat bottom) from the IB attracts price back to 'repair' it. The market revisits these incomplete auctions to create proper excess.",
    parameters: "Visible poor high/low on TPO chart (flat edge, no tail). Price moves away then returns. Volume supports the repair move. Profile shows the structural weakness.",
    conditions: "Clear poor high/low from earlier in session. Price has moved away and created excess on the other side. Time available for repair before session end.",
    confluences: "Market profile structure, unfinished auction, VPOC proximity, rotational day type.",
    stopPlacement: "Beyond the swing that initiated the repair move.",
    management: "Target the poor high/low level. Once repaired (excess created), reassess for continuation or reversal."
  },
  {
    id: 26, name: "Breakout-Pullback-Continuation (BPC)",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "60–65%", rr: "2:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "Classic three-step sequence: break a key level, pull back to retest it (old resistance = new support or vice versa), then continue in breakout direction. The pullback-to-retest is the entry.",
    parameters: "Clean break of a key level with volume. Pullback to the broken level on declining volume. Level holds as new support/resistance (engulfing or pin bar at level). Continuation with renewed volume.",
    conditions: "Level was significant (tested multiple times before break). Break was genuine (not just a wick). Pullback is orderly and tests the level. No stronger level immediately ahead.",
    confluences: "Prior support/resistance role reversal, VWAP alignment, delta confirmation on retest, Fibonacci confluence at retest.",
    stopPlacement: "Beyond the retest candle or back inside the broken level.",
    management: "Target next key level or measured move. Trail with structure."
  },
  {
    id: 27, name: "Failed Breakout Reversal",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "55–60%", rr: "2.5:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Breakout of a key level fails and reverses. The failure traps breakout traders whose stops fuel the reversal move. Better when breakout was against the prevailing trend.",
    parameters: "Break beyond key level. Failure to hold (price returns inside within 3–5 bars). Rejection candle on return. Volume confirms the failure (higher volume on reversal than breakout).",
    conditions: "Breakout against higher timeframe trend. Low volume on breakout. Key level has been tested many times (weakening it). Divergent momentum at breakout.",
    confluences: "Higher TF trend, momentum divergence, volume divergence, Wyckoff upthrust/spring, trapped trader stops.",
    stopPlacement: "Beyond the failed breakout high/low.",
    management: "Target opposite side of the range. Trapped traders' stops fuel the move."
  },
  {
    id: 28, name: "Value Area Migration Trade",
    time: "mid-morning", window: "10:00–11:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Today's developing value area is migrating (shifting) relative to yesterday's. If migrating higher, buy pullbacks to developing VAL. If migrating lower, sell rallies to developing VAH.",
    parameters: "Today's developing VA clearly above/below yesterday's VA. VPOC migrating directionally. Price respecting the developing VA edges. Volume profile confirming directional development.",
    conditions: "Trend day or normal variation day. Developing VA not overlapping prior day VA significantly. VWAP trending in migration direction.",
    confluences: "Developing VPOC direction, VWAP slope, prior day VA edges, IB direction.",
    stopPlacement: "Beyond the developing VA edge (VAL for longs, VAH for shorts).",
    management: "Target developing VAH (longs) or VAL (shorts). Reassess at each VA edge."
  },

  // ═══════════════════════════════════════════════
  // EU LUNCH / QUIET PERIOD (11:30–13:30 CET)
  // ═══════════════════════════════════════════════
  {
    id: 29, name: "Range Compression Squeeze",
    time: "lunch", window: "11:30–13:30",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "base-hit",
    bias: "Both",
    description: "During lunch, volatility compresses into a tight range. Bollinger Bands narrow, ATR drops. This compression stores energy for the next expansion (usually pre-US or US open). The breakout direction from compression is the trade.",
    parameters: "Range < 30% of morning range. Bollinger Band width at session low. Volume at session low. Multiple inside bars on 15-min chart.",
    conditions: "Morning session established a trend or range. Compression is orderly (not choppy). No major news expected during compression. Volume drying up confirms genuine quiet.",
    confluences: "Bollinger Band squeeze, ATR compression, volume dry-up, inside bars, coiling price action.",
    stopPlacement: "Opposite side of the compression range.",
    management: "Wait for break with volume. Target 1x compression range as minimum. Let it run into US session if trend continues."
  },
  {
    id: 30, name: "Quiet Period Fade",
    time: "lunch", window: "11:30–13:30",
    frequency: "3x/week", occurrence: "3/5 days",
    winRate: "60–65%", rr: "1:1 to 1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "During low-volume lunch period, any move to the range extremes tends to fade. Market lacks conviction to break. Fade extremes back toward VWAP/range center.",
    parameters: "Price at morning range extreme during lunch hours. Low volume on the move to extreme. No catalyst for breakout. RSI at extreme.",
    conditions: "Morning established a range (not a trend day). Lunch volume < 50% of morning average. No US pre-market news pending. Price not breaking into new territory.",
    confluences: "Morning range edges, VWAP as center, low volume, time of day statistics, rotational day type.",
    stopPlacement: "Beyond the morning range extreme (small stop due to low vol).",
    management: "Target VWAP or range center. Small size — lunch moves can be choppy."
  },
  {
    id: 31, name: "VWAP Magnet Trade",
    time: "lunch", window: "11:30–13:30",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "60–65%", rr: "1:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "During quiet periods, price gravitates toward VWAP like a magnet. If price is away from VWAP during lunch, expect a drift toward it. Enter in the direction of VWAP.",
    parameters: "Price > 0.5 SD from VWAP during lunch. Slow, grinding price action toward VWAP. Low volume confirms drift, not impulse. VWAP relatively flat.",
    conditions: "Non-trend day. Price away from VWAP during low-activity period. No catalyst to maintain separation. VWAP slope flattening.",
    confluences: "VWAP standard deviation bands, mean reversion stats, low volume, lunch time statistics.",
    stopPlacement: "Beyond the session extreme or recent swing.",
    management: "Target VWAP touch. Take full profit — these are small moves."
  },
  {
    id: 32, name: "Lunch Range Breakout (Rare)",
    time: "lunch", window: "11:30–13:30",
    frequency: "1x/week or less", occurrence: "0–1/5 days",
    winRate: "50–55%", rr: "2.5:1+", probability: "Low but high reward",
    type: "rare",
    bias: "Both",
    description: "Occasionally, the lunch range breaks with conviction (news, US pre-market move, institutional activity). These are rare but can lead to large moves because most traders are sidelined.",
    parameters: "Break of lunch range on volume > 2x lunch average. Strong 5-min candle beyond range. US futures moving in sympathy. Possibly news-driven.",
    conditions: "Unexpected catalyst during lunch. US pre-market making a significant move. Institutional activity visible on tape. Break aligns with morning trend.",
    confluences: "US futures correlation, news catalyst, volume spike, morning trend continuation.",
    stopPlacement: "Inside the lunch range.",
    management: "Let it run — these can be powerful. Trail with 5-min swing structure."
  },
  {
    id: 33, name: "Absorption at Extremes",
    time: "lunch", window: "11:30–13:30",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "60–65%", rr: "1.5:1", probability: "Medium-High",
    type: "standard",
    bias: "Both",
    description: "During lunch, large passive orders absorb at the morning range extremes. Visible on the footprint chart as large resting bids/offers that price cannot push through despite multiple attempts.",
    parameters: "Multiple tests of a level (3+) with price unable to break. Footprint shows large passive orders at the level. Volume at the level increases but price doesn't move. Absorption pattern visible.",
    conditions: "Clear level being defended. Large orders visible on tape/footprint. Low aggression from breakout side. Multiple tests confirm the defense.",
    confluences: "Key level defense, footprint absorption, multiple tests, order flow imbalance.",
    stopPlacement: "Beyond the absorption level.",
    management: "Fade back toward range center. These setups are defensive — don't expect large moves."
  },
  {
    id: 34, name: "Consolidation Flag / Pennant",
    time: "lunch", window: "11:30–13:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "After a morning trend move, price forms a flag or pennant during lunch. Declining volume, narrowing range. The breakout from the pattern in the trend direction is the trade, usually triggered by US pre-market activity.",
    parameters: "Clear pole (morning trend move) followed by flag/pennant pattern. Declining volume during pattern. Pattern against the trend (bull flag angles down, bear flag angles up). Width narrows over time.",
    conditions: "Morning established clear trend. Pattern is orderly (not wide/choppy). Volume confirms consolidation. Pattern breakout aligns with trend.",
    confluences: "Morning trend direction, declining volume, narrowing range, VWAP as pattern support/resistance.",
    stopPlacement: "Beyond the pattern's opposite edge.",
    management: "Target measured move (pole length from breakout). Trail with pattern structure."
  },

  // ═══════════════════════════════════════════════
  // PRE-US / AFTERNOON SESSION (13:30–15:30 CET)
  // ═══════════════════════════════════════════════
  {
    id: 35, name: "Pre-US Positioning Move",
    time: "pre-us", window: "13:30–15:30",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "As the US open approaches, institutional flow increases. Large players position for the US session, creating directional moves that precede the US open. Often aligns with US futures pre-market direction.",
    parameters: "Volume increase vs lunch period (>1.5x). Directional move starting 13:30–14:00. US futures aligning in same direction. Delta shift visible.",
    conditions: "US pre-market showing clear direction. European session digested morning move. Fresh catalyst (US pre-market data, earnings pre-announcements). Volume returning to market.",
    confluences: "US futures direction, volume pickup, DAX-ES correlation, sector flow, pre-market US data releases.",
    stopPlacement: "Beyond the lunch range extreme opposite to positioning direction.",
    management: "Target morning extreme or IB extension. Consider holding into US open for continuation."
  },
  {
    id: 36, name: "US Economic Data Release Trade",
    time: "pre-us", window: "13:30–15:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "50–55%", rr: "2:1+", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Major US economic data (CPI, NFP, PPI, FOMC) released at 14:30 or 15:00 CET causes volatility spike. Trade the reaction, not the news. Wait for the initial spike, then trade the follow-through or fade.",
    parameters: "Scheduled data release. Initial spike creates range. Wait 2–5 min for dust to settle. Enter on first clean setup after spike (BPC, flag, spring/upthrust at spike extreme).",
    conditions: "High-impact data scheduled. Wide stops required due to volatility. Avoid trading the first 1–2 min (noise). Wait for a recognizable pattern to form after the spike.",
    confluences: "Data vs expectations, US futures reaction, bond market reaction, prior positioning (if consensus was one-sided).",
    stopPlacement: "Beyond the data release spike extreme.",
    management: "Target 1x spike range as minimum. These moves can be extended — trail with 1-min structure after entry."
  },
  {
    id: 37, name: "Range Extension Attempt",
    time: "pre-us", window: "13:30–15:30",
    frequency: "3x/week", occurrence: "3/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "After lunch compression, market attempts to extend the morning range in one direction. This is the first test of range expansion since the morning. Trade the break of the lunch range in the direction of the morning trend.",
    parameters: "Break of lunch range on increasing volume. Direction aligns with morning trend. US futures confirming. Delta supporting the break. Volume > lunch average.",
    conditions: "Lunch range well-defined. Morning trend established direction. US futures cooperating. No major US data imminent.",
    confluences: "Morning trend direction, US futures, lunch range break, volume confirmation, developing value area direction.",
    stopPlacement: "Inside the lunch range (midpoint).",
    management: "Target morning range extreme, then IB extension. Hold for US open if momentum continues."
  },
  {
    id: 38, name: "Divergence Reversal",
    time: "pre-us", window: "13:30–15:30",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Price makes a new high/low for the session but momentum indicators (RSI, MACD, cumulative delta) diverge. The divergence signals weakening trend and potential reversal. Best when at a key level.",
    parameters: "New session high/low with RSI divergence. Cumulative delta divergence. Decreasing volume on new extreme. Reversal candle at the divergent extreme.",
    conditions: "Extended move that's been running all morning. Multiple touches of momentum extreme. Key level at the session extreme. US session context may shift direction.",
    confluences: "RSI divergence, delta divergence, key level, Fibonacci extension, volume profile thin area at extreme.",
    stopPlacement: "Beyond the divergent high/low.",
    management: "Target VWAP or morning range center. Partial at 50% retracement."
  },
  {
    id: 39, name: "News Spike Fade",
    time: "pre-us", window: "13:30–15:30",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "50–55%", rr: "2:1+", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Unexpected news causes a spike. The initial reaction overshoots, and the market fades back as the news is digested. Fade the spike once momentum stalls, especially if the spike hit a key level.",
    parameters: "Sharp spike (>0.5% in 1–2 min). Spike into key level (PDH/PDL, VA edge, prior swing). Volume climax at spike extreme. Momentum stalls (candle gets smaller). Reversal candle forms.",
    conditions: "News is not game-changing (geopolitical risk is harder to fade). Spike into known support/resistance. Market was balanced before news. Quick reversal after spike (within 5 min).",
    confluences: "Key level at spike extreme, volume climax, reversal candle, prior balance area as target.",
    stopPlacement: "Beyond the spike extreme.",
    management: "Target 50–100% retrace of spike. Quick setup — if it doesn't work fast, exit."
  },
  {
    id: 40, name: "EU/US Correlation Catch-Up",
    time: "pre-us", window: "13:30–15:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium",
    type: "base-hit",
    bias: "Both",
    description: "When US futures (ES, NQ) make a pre-market move that European indices (DAX, OMX) haven't yet reflected, the EU instruments catch up. Trade the lagging instrument in the direction of the US move.",
    parameters: "US futures moving > 0.3% while EU flat. EU hasn't repriced the US move. Correlation coefficient is high (>0.7) historically. Volume in US pre-market confirms conviction.",
    conditions: "Clear US pre-market direction. EU index has been quiet (lunch). Correlation historically strong for these instruments. No EU-specific counter-catalyst.",
    confluences: "US futures direction, historical correlation, volume in US pre-market, EU instrument at a key level where catch-up aligns.",
    stopPlacement: "Beyond the current EU range extreme opposite to catch-up direction.",
    management: "Target proportional move to US (beta-adjusted). Take profits before US open volatility."
  },

  // ═══════════════════════════════════════════════
  // US CASH OPEN (15:30–16:30 CET)
  // ═══════════════════════════════════════════════
  {
    id: 41, name: "US Open Drive",
    time: "us-open", window: "15:30–16:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "60–65%", rr: "2:1+", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Similar to EU opening drive. The US cash open creates a strong directional move. Often extends the EU trend or reverses it. The first 10–15 minutes of US trading set direction for the next hour.",
    parameters: "Strong first 5-min bar at US open. Volume spike > 2x pre-market average. Delta confirming direction. ES/NQ breaking their IB range.",
    conditions: "US pre-market aligned with drive direction. No conflicting EU position to unwind. Earnings/sector catalysts supporting. No major data release in next 30 min.",
    confluences: "US futures IB break, volume spike, DAX-ES correlation, sector leadership, cumulative delta direction.",
    stopPlacement: "Beyond the first 5-min bar of US session.",
    management: "Trail with 5-min US structure. Target US IB extension."
  },
  {
    id: 42, name: "US Open Reversal",
    time: "us-open", window: "15:30–16:30",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "55–60%", rr: "2.5:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "The US open reverses the EU session trend. Common when the EU session was extended in one direction and the US brings fresh liquidity to fade the move. The reversal often traps late EU trend followers.",
    parameters: "EU session extended (>1x average daily range in one direction). US open shows immediate counter-direction flow. Delta shifts at US open. Volume spike in reversal direction.",
    conditions: "EU session was a trend day that's now extended. US has reason to disagree (sector rotation, data, earnings). Key reversal level being tested at US open. Late EU traders visible (stop hunt material).",
    confluences: "Extended EU move, reversal at key level, US delta shift, trapped EU traders, Fibonacci extension at EU extreme.",
    stopPlacement: "Beyond the EU session extreme.",
    management: "Target EU afternoon levels (VWAP, IB range). These reversals can be powerful — trail wide."
  },
  {
    id: 43, name: "US ORB on EU Instruments",
    time: "us-open", window: "15:30–16:30",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Apply the ORB concept to EU instruments using the US open as the trigger. The first 5–15 min range after US cash open on DAX/OMX creates a breakout setup.",
    parameters: "Define range of first 5–15 min after 15:30 CET on the EU instrument. Break of this range with US volume confirmation. Direction aligns with US market direction.",
    conditions: "EU instrument reacts to US open (correlation). Range is tight (< average 15-min range). US market confirms the breakout. Volume supports.",
    confluences: "ES/NQ direction, US volume, EU instrument at key level, VWAP on EU instrument.",
    stopPlacement: "Opposite side of the US-session opening range.",
    management: "Target 1–1.5x range width. Trail with US market structure."
  },
  {
    id: 44, name: "Second Leg Move (EU Session Extension)",
    time: "us-open", window: "15:30–16:30",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Both",
    description: "The EU morning created the first leg. After lunch consolidation, the US open triggers the second leg in the same direction. Measured move concept: second leg = first leg.",
    parameters: "First leg defined (morning trend move). Consolidation during lunch (flag/pennant/range). US open breaks the consolidation in first leg direction. Measured move target = first leg length projected from consolidation.",
    conditions: "Clear first leg from morning. Orderly consolidation (not reversal). US session confirming direction. Volume pickup on second leg initiation.",
    confluences: "Measured move projection, flag/pennant breakout, US session confirmation, morning trend continuation.",
    stopPlacement: "Below the consolidation low (longs) or above consolidation high (shorts).",
    management: "Target measured move (first leg = second leg). Trail with 5-min structure."
  },
  {
    id: 45, name: "US Gap Trade on EU Instruments",
    time: "us-open", window: "15:30–16:30",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "US cash opens with a gap relative to prior US close. EU instruments respond with a sympathy move. Trade the EU instrument in direction of US gap continuation or gap fill based on gap type.",
    parameters: "US cash opens with >0.3% gap. EU instrument moves in sympathy. Determine if gap and go or gap fill likely based on US overnight context. Trade EU instrument accordingly.",
    conditions: "US gap is significant. EU instrument has historically strong correlation. No EU-specific counter-factors. US gap direction aligns with or conflicts with EU trend (determine the trade).",
    confluences: "US gap direction, historical gap statistics, EU-US correlation, EU instrument at key level.",
    stopPlacement: "Beyond the EU instrument's reaction range to the US open.",
    management: "Target proportional to US gap size. Quick trade — resolve within 30 min."
  },

  // ═══════════════════════════════════════════════
  // ALL-DAY / CONTEXT-INDEPENDENT SETUPS
  // ═══════════════════════════════════════════════
  {
    id: 46, name: "VWAP Bounce",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "60–65%", rr: "1.5:1", probability: "High",
    type: "base-hit",
    bias: "Long (above VWAP) / Short (below VWAP)",
    description: "Price pulls back to VWAP and bounces in the trend direction. VWAP acts as dynamic support in uptrends and dynamic resistance in downtrends. The most reliable intraday support/resistance.",
    parameters: "Price approaching VWAP from above (long) or below (short). VWAP slope confirms trend. Volume declines on approach to VWAP. Reversal candle at VWAP. Delta confirms direction at touch.",
    conditions: "Established trend day or directional session. VWAP has been respected (previous bounces). No key level conflicting at VWAP. Volume confirms the bounce.",
    confluences: "Trend direction, VWAP slope, EMA alignment, prior swing levels at VWAP, delta shift at VWAP.",
    stopPlacement: "Through VWAP by 2–3 ticks (it should hold if the setup is valid).",
    management: "Target prior swing or session extreme. VWAP bounces can lead to extended moves on trend days."
  },
  {
    id: 47, name: "VWAP Rejection / Cross",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Price rallies/sells into VWAP from below/above and gets rejected. Signals that the prevailing direction is still in control. The rejection at VWAP is the entry.",
    parameters: "Price approaches VWAP from the losing side. Strong rejection candle at VWAP. Volume spike at rejection. VWAP holds (no clean cross). Delta confirms rejection.",
    conditions: "Trend is established (not first hour of session). VWAP has been resistant to crossing. Multiple tests of VWAP from same side (building a case).",
    confluences: "Trend direction, multiple VWAP tests, delta rejection, reversal candle pattern.",
    stopPlacement: "Through VWAP to the other side.",
    management: "Target session extreme in the rejection direction."
  },
  {
    id: 48, name: "Previous Day High/Low Test",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days (one of PDH/PDL is tested almost daily)",
    winRate: "55–60%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "PDH and PDL are among the most important intraday levels. Price tests these levels almost every session. The reaction at PDH/PDL (hold or break) determines the next move. Fade if level holds, join if level breaks with conviction.",
    parameters: "Price approaching PDH or PDL. First test has higher probability of rejection. Volume behavior at test (climactic = reversal likely, building = break likely). Candle pattern at level.",
    conditions: "Level is clearly defined. First test of the day (higher probability). Market structure supports the expected reaction. No conflicting major level nearby.",
    confluences: "PDH/PDL alignment with VA edges, Fibonacci levels, round numbers, overnight high/low, VWAP proximity.",
    stopPlacement: "Beyond PDH/PDL by the instrument's noise range (3–5 ticks for DAX, 1–2 points for ES).",
    management: "If fading: target VWAP or session VPOC. If joining break: target measured move."
  },
  {
    id: 49, name: "Point of Control (VPOC) Magnet",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "65–70%", rr: "1:1 to 1.5:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "The VPOC (Volume Point of Control) — the price level with the most volume — acts as a magnet. Price tends to return to VPOC. When price is away from VPOC, expect a drift back.",
    parameters: "Price > 0.5x ATR from developing or prior day VPOC. No trend day conditions. Volume declining at extreme. Price shows signs of reversal toward VPOC.",
    conditions: "Rotational/balanced day type. VPOC clearly defined (not migrating). Time to mean revert (not end of session). No strong catalyst maintaining separation.",
    confluences: "Prior day VPOC, developing VPOC, VWAP proximity to VPOC, mean reversion statistics.",
    stopPlacement: "Beyond the session extreme away from VPOC.",
    management: "Target VPOC level. High win rate but moderate reward — position size accordingly."
  },
  {
    id: 50, name: "Value Area High/Low (VAH/VAL) Fade",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Price tests the edges of value (VAH/VAL from prior day or developing). The 80% rule: if price opens inside value and breaks out, it has an 80% chance of returning to the other side. Fade the VA edges back toward VPOC.",
    parameters: "Price at VAH or VAL. Opening inside prior day VA (80% rule context). Rejection candle at VA edge. Volume shows responsive activity at edge. Delta shifts at VA edge.",
    conditions: "Price opened inside prior day VA. First test of VA edge. No trend day signals. Responsive activity visible. Balanced overnight session.",
    confluences: "80% rule, PDH/PDL proximity, VWAP alignment, responsive vs initiative activity, delta shift.",
    stopPlacement: "Beyond VAH/VAL by instrument noise.",
    management: "Target VPOC (center of value). Partial at halfway."
  },
  {
    id: 51, name: "80% Rule Trade",
    time: "all-day", window: "Any",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "65–70% (by definition)", rr: "1.5:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "When price opens inside the prior day's value area and then rotates to one edge (VAH or VAL), there is an ~80% probability that price will travel to the opposite VA edge. This is a statistical edge based on market auction theory.",
    parameters: "Opening price inside prior day VA. Price reaches one VA edge. Confirmation that value is being accepted (no breakout). Entry on rejection of VA edge. Target opposite VA edge.",
    conditions: "Open inside prior day VA (mandatory). Price reaches one VA edge within first 2 hours. VA edge holds (rejection). No trend day signals. Volume supports rotational behavior.",
    confluences: "Prior day VA edges, VPOC as intermediate target, developing profile confirming balance, low IB range.",
    stopPlacement: "Beyond the VA edge being faded.",
    management: "Target opposite VA edge. VPOC as partial target."
  },
  {
    id: 52, name: "Wyckoff Accumulation (Intraday)",
    time: "all-day", window: "Any (typically 30–90 min structure)",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "3:1", probability: "Medium-High",
    type: "high-value",
    bias: "Long",
    description: "Full Wyckoff accumulation schematic playing out on intraday timeframe. PS → SC → AR → ST → Spring → Test → SOS → LPS → Breakout. The spring or LPS is the entry. Requires patience to identify the full structure.",
    parameters: "Downtrend leading into range (Selling Climax). Range with support holding (Automatic Rally sets top). Secondary Test on lower volume. Spring below support on low volume. Sign of Strength rally. Last Point of Support pullback.",
    conditions: "Clear downtrend preceding. Range forms with identifiable Wyckoff phases. Volume pattern matches schematic. Spring on low volume (key). SOS breaks above range with volume.",
    confluences: "Wyckoff phases, volume pattern, delta analysis at each phase, key levels at range boundaries, higher TF demand.",
    stopPlacement: "Below the spring low.",
    management: "Target measured move from range (range height projected from breakout). Hold for trend. These are high-conviction trades."
  },
  {
    id: 53, name: "Wyckoff Distribution (Intraday)",
    time: "all-day", window: "Any (typically 30–90 min structure)",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "3:1", probability: "Medium-High",
    type: "high-value",
    bias: "Short",
    description: "Full Wyckoff distribution schematic on intraday timeframe. PSY → BC → AR → ST → UT/UTAD → Test → SOW → LPSY → Breakdown. The upthrust or LPSY is the entry.",
    parameters: "Uptrend leading into range (Buying Climax). Range with resistance holding. Secondary Test on lower volume. Upthrust above resistance on low volume. Sign of Weakness breakdown. Last Point of Supply rally.",
    conditions: "Clear uptrend preceding. Range with Wyckoff distribution phases. Volume matches schematic. Upthrust on low volume (key). SOW breaks below range with volume.",
    confluences: "Wyckoff phases, volume, delta at phases, key levels, higher TF supply.",
    stopPlacement: "Above the upthrust high.",
    management: "Target measured move from range. Hold for trend."
  },
  {
    id: 54, name: "Sign of Strength (SOS) Breakout",
    time: "all-day", window: "Any",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Long",
    description: "After accumulation or re-accumulation, the SOS is the first strong rally that breaks above the range with volume and widening spread. Confirms the accumulation is complete. The SOS or subsequent pullback (LPS) is the entry.",
    parameters: "Strong breakout bar with wide spread and high volume. Breaks above resistance of the accumulation range. Volume significantly higher than range average. Follow-through in subsequent bars.",
    conditions: "Accumulation structure completed. Volume dried up during range. SOS bar is the widest and highest volume of the range. Break is clean (not just a wick).",
    confluences: "Wyckoff accumulation complete, volume surge, delta shift, VWAP break.",
    stopPlacement: "Below the SOS bar low or below LPS.",
    management: "Target measured move. Trail with pullback structure."
  },
  {
    id: 55, name: "Sign of Weakness (SOW) Breakdown",
    time: "all-day", window: "Any",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Short",
    description: "Mirror of SOS. After distribution, the SOW is the first strong decline that breaks below the range with volume. Confirms distribution complete. The SOW or subsequent rally (LPSY) is the entry.",
    parameters: "Strong breakdown bar with wide spread and high volume. Breaks below support. Volume surge. Follow-through.",
    conditions: "Distribution structure completed. SOW bar widest and highest volume. Break is clean.",
    confluences: "Wyckoff distribution complete, volume surge, delta shift, VWAP break.",
    stopPlacement: "Above SOW bar high or above LPSY.",
    management: "Target measured move. Trail."
  },
  {
    id: 56, name: "Three Drives Pattern",
    time: "all-day", window: "Any",
    frequency: "1x/week", occurrence: "1/5 days",
    winRate: "55–60%", rr: "2.5:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Price makes three pushes (drives) in one direction, each on declining momentum. The third drive is the exhaustion move. Reversal after the third drive. Harmonic pattern based on Fibonacci ratios.",
    parameters: "Three distinct pushes in one direction. Each push makes a new extreme but with less momentum. Drive 2 = 1.272 or 1.618x extension of Drive 1 correction. Drive 3 = 1.272 or 1.618x extension of Drive 2 correction. Momentum divergence on third drive.",
    conditions: "Three clear drives visible. Declining volume on each successive drive. Momentum divergence. Key level at third drive extreme. Fibonacci confluence.",
    confluences: "Fibonacci extensions, momentum divergence, volume decline, key level at third drive.",
    stopPlacement: "Beyond the third drive extreme.",
    management: "Target Drive 2 pullback level first, then Drive 1 pullback level."
  },
  {
    id: 57, name: "Head & Shoulders (Intraday)",
    time: "all-day", window: "Any (forms over 1–3 hours)",
    frequency: "1x/week", occurrence: "1/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both (H&S top = short, inverse = long)",
    description: "Classic H&S pattern forming on 5 or 15-min chart intraday. Left shoulder, head, right shoulder with neckline. Break of neckline with volume confirms. Measured move = head-to-neckline distance.",
    parameters: "Three swing highs (H&S top) or lows (inverse). Middle swing (head) is highest/lowest. Neckline connecting the troughs/peaks between shoulders. Volume declining from left shoulder to right shoulder. Neckline break with volume.",
    conditions: "Pattern forms over at least 1 hour. Volume pattern matches (declining). Right shoulder has less momentum than left. Neckline break is on volume.",
    confluences: "Volume decline, neckline at key level, measured move target at key level, momentum divergence at head.",
    stopPlacement: "Beyond the right shoulder.",
    management: "Target measured move. Neckline retest is common — consider adding there."
  },
  {
    id: 58, name: "Measured Move / AB=CD",
    time: "all-day", window: "Any",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Price tends to move in equal legs. After a move (AB) and a pullback (BC), the next leg (CD) tends to equal the first (AB=CD). Project the measured move for targets and potential reversal zones.",
    parameters: "First leg (AB) clearly defined. Pullback (BC) 38.2–61.8% of AB. Projection target (D) at AB=CD, 1.272 or 1.618 extensions. Reversal candle at projected D point.",
    conditions: "Clear AB leg. Orderly BC pullback. D point aligns with other key level. Volume confirms the pattern.",
    confluences: "Fibonacci projections, key level at target, momentum analysis at D, volume at D.",
    stopPlacement: "Beyond point D or beyond the CD leg extreme.",
    management: "Take profits at AB=CD. If momentum continues, trail for 1.272 or 1.618 extension."
  },
  {
    id: 59, name: "Trend Reversal — Climax + Channel Break",
    time: "all-day", window: "Any",
    frequency: "1x/week", occurrence: "1/5 days",
    winRate: "55–60%", rr: "3:1", probability: "Medium",
    type: "high-value",
    bias: "Both",
    description: "An extended trend reaches climax (volume spike, wide spread bar, exhaustion). Price then breaks the trend channel. The combination of climax + channel break signals a meaningful reversal, not just a pullback.",
    parameters: "Extended trend (4+ swings in channel). Climactic bar at extreme (widest bar, highest volume). Channel trendline break. Higher timeframe key level at climax point. Follow-through after channel break.",
    conditions: "Trend has been in place for extended period (>2 hours). Climax characteristics visible. Channel is well-defined. Higher timeframe context supports reversal.",
    confluences: "Trend channel, climax bar, key level, momentum divergence, volume climax, higher TF structure.",
    stopPlacement: "Beyond the climax extreme.",
    management: "Target VWAP or 50% retrace of the entire trend. Trail with new counter-trend structure."
  },
  {
    id: 60, name: "Engulfing at Key Level",
    time: "all-day", window: "Any",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Bullish or bearish engulfing candle forms at a key level (PDH/PDL, VAH/VAL, VWAP, round number). The engulfing pattern shows a shift in control and combined with the key level provides a high-probability entry.",
    parameters: "Engulfing candle (current bar completely engulfs prior bar's range). Occurs at a key level. Volume on engulfing bar > prior bar. Delta confirms direction shift on engulfing bar.",
    conditions: "Key level present. Engulfing pattern is clean (full body engulf). Volume confirms. No immediate counter-level in the way.",
    confluences: "Key level, volume surge, delta shift, time of day (avoid lunch engulfings).",
    stopPlacement: "Beyond the engulfing candle's range.",
    management: "Target next key level. Quick resolution expected — if it stalls, reduce."
  },
  {
    id: 61, name: "Pin Bar / Hammer at Key Level",
    time: "all-day", window: "Any",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "base-hit",
    bias: "Both",
    description: "Pin bar (long wick, small body) forms at a key level, showing rejection. The wick shows that the level was tested but buyers/sellers defended aggressively. Entry on the close of the pin bar.",
    parameters: "Wick > 2x body length. Occurs at key level. Volume spike on the wick (test). Close back inside the range. Wick direction = tested and rejected.",
    conditions: "Key level clearly defined. Pin bar is clean (long wick, small body at opposite end). Volume confirms the rejection. No conflicting signals.",
    confluences: "Key level, volume spike, delta rejection, higher TF support/resistance.",
    stopPlacement: "Beyond the pin bar wick.",
    management: "Target 1:1 to 2:1 RR. Quick resolution expected."
  },
  {
    id: 62, name: "Inside Bar Breakout at Key Level",
    time: "all-day", window: "Any",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Inside bar (range within prior bar) forms at a key level, representing compression/indecision. Break of the inside bar in the direction supported by the key level. Tight stop (inside bar range is small).",
    parameters: "Inside bar at key level. Prior bar showed rejection at key level. Inside bar = consolidation/decision. Break direction aligns with key level expectation. Volume on break.",
    conditions: "Key level present. Inside bar is genuinely small (< 50% of prior bar). Break is clean with volume. Direction aligns with bigger picture.",
    confluences: "Key level, compression, volume on break, trend direction.",
    stopPlacement: "Opposite side of inside bar.",
    management: "Target 2x inside bar range minimum. Trail with structure."
  },
  {
    id: 63, name: "Double Distribution Day (Trend Day Variant)",
    time: "all-day", window: "Full session",
    frequency: "1x/week", occurrence: "1/5 days",
    winRate: "65–70% (once identified)", rr: "3:1+", probability: "High once confirmed",
    type: "high-value",
    bias: "Both",
    description: "Price establishes value in one area (first distribution), then migrates to establish value in a new area (second distribution), connected by a single-print bridge. Signals a strong trend day with two balance areas.",
    parameters: "First balance area visible on profile. Migration move (single prints connecting). Second balance area developing at new price level. Volume confirms both areas. VPOC migrates to second area.",
    conditions: "IB break that doesn't look back. Single prints in the migration. New balance forming at new price level. No return to first balance area. One-time framing on 30-min.",
    confluences: "IB break, single prints, VPOC migration, one-time framing, P or b profile shape, trend day characteristics.",
    stopPlacement: "Below the second distribution's developing VAL (longs) or above VAH (shorts).",
    management: "Hold for the full session. These are the biggest intraday moves. Trail with 30-min structure."
  },
  {
    id: 64, name: "P-Profile Day (Trend Up)",
    time: "all-day", window: "Full session",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Long",
    description: "Profile resembles the letter P: thin tail at the bottom (early selling quickly absorbed), wide body of value at the top. Indicates buying throughout the session with value building at highs.",
    parameters: "Early session low on volume. Steady buying throughout. Value area in the upper 40% of range. Long lower tail, wide upper body on profile. VPOC near highs.",
    conditions: "Morning shows buying interest. Value migrating higher. Pullbacks are shallow. Profile developing P shape by midday.",
    confluences: "VWAP rising, one-time framing up, value area migrating higher, excess at low.",
    stopPlacement: "Below the developing VAL or day's excess low.",
    management: "Buy pullbacks to developing VAL. Hold for trend."
  },
  {
    id: 65, name: "b-Profile Day (Trend Down)",
    time: "all-day", window: "Full session",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Short",
    description: "Mirror of P-profile. Thin tail at top (early buying quickly absorbed), wide value at bottom. Indicates selling throughout with value building at lows.",
    parameters: "Early session high on volume. Steady selling. Value area in lower 40% of range. Long upper tail, wide lower body. VPOC near lows.",
    conditions: "Morning shows selling interest. Value migrating lower. Rallies are shallow. Profile developing b shape.",
    confluences: "VWAP falling, one-time framing down, value area migrating lower, excess at high.",
    stopPlacement: "Above developing VAH or day's excess high.",
    management: "Sell rallies to developing VAH. Hold for trend."
  },
  {
    id: 66, name: "Neutral Day Fade",
    time: "all-day", window: "Full session",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "60–65%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Day type where range is limited and price rotates around VWAP/VPOC. No trend. Fade the extremes back toward center. Identified early by narrow IB, balanced profile, flat VWAP.",
    parameters: "IB range < 50% of average. VWAP flat. Profile balanced (D-shaped). Price rotating. Volume low. No directional catalyst.",
    conditions: "No catalyst. Prior day was trend day (consolidation follows). IB narrow. VWAP flat. Profile balanced by mid-morning.",
    confluences: "Narrow IB, flat VWAP, balanced profile, low volume, prior trend day (mean reversion).",
    stopPlacement: "Beyond the developing range extreme.",
    management: "Fade extremes, target VWAP/VPOC. Small size — range is limited."
  },
  {
    id: 67, name: "Key Level Confluence Trade",
    time: "all-day", window: "Any",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "65–70%", rr: "3:1", probability: "High",
    type: "high-value",
    bias: "Both",
    description: "When multiple independent key levels converge at the same price (PDH + VAH + Fibonacci + round number + weekly level), the confluence creates a super-level. Reactions at these levels are more reliable and more powerful.",
    parameters: "3+ independent levels converging within 2–3 ticks. Price approaching the confluence zone. Reversal candle at zone. Volume confirms reaction. Delta shifts at zone.",
    conditions: "Genuine confluence (3+ independent references). First test of the confluence zone. Volume and delta support the expected reaction. Time of day supports follow-through.",
    confluences: "By definition — this setup IS about confluence. PDH/PDL, VAH/VAL, VPOC, Fibonacci, round numbers, weekly/monthly levels, VWAP ±SD.",
    stopPlacement: "Beyond the confluence zone.",
    management: "High conviction — target 3:1+ RR. These are the best trades. Size up."
  },
  {
    id: 68, name: "Fibonacci Cluster Reversal",
    time: "all-day", window: "Any",
    frequency: "2x/week", occurrence: "2/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Multiple Fibonacci levels from different swing measurements cluster at the same price. The cluster acts as a strong support/resistance zone. Look for reversal signals at the cluster.",
    parameters: "2+ Fibonacci levels from different measurements converging (e.g., 61.8% of move A and 38.2% of move B at same price). Reversal candle at cluster. Volume confirmation.",
    conditions: "Genuine Fibonacci cluster (not forced). Price approaching on declining momentum. Reversal signal at cluster. No trend day conditions overriding.",
    confluences: "Multiple Fibonacci levels, key level alignment, volume, momentum divergence.",
    stopPlacement: "Beyond the Fibonacci cluster zone.",
    management: "Target the next Fibonacci level or prior swing."
  },
  {
    id: 69, name: "Round Number / Psychological Level",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "50–55%", rr: "1.5:1", probability: "Medium",
    type: "base-hit",
    bias: "Both",
    description: "Round numbers (DAX: 100s; ES: 25s/50s; NQ: 50s/100s) act as psychological support/resistance. Institutional orders cluster at these levels. First test of a round number has the highest probability of reaction.",
    parameters: "Price approaching major round number. First test of this level in the session. Reversal signal at the number. Volume/delta confirmation. Larger round numbers (500s, 1000s) are stronger.",
    conditions: "First test is best. Round number aligns with another key level (stronger). No trend day conditions overriding. Volume confirms the reaction.",
    confluences: "Other key levels at the same round number, options expiry levels, institutional positioning.",
    stopPlacement: "Beyond the round number by instrument noise.",
    management: "Small target (scalp at round numbers unless it aligns with bigger setup)."
  },
  {
    id: 70, name: "Opening Price Retest",
    time: "all-day", window: "Any (usually within first 2 hours)",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "The cash open price acts as a key reference point all session. Price often retests the opening price after the initial move. The reaction at the opening price (hold or break) gives directional bias.",
    parameters: "Track the exact cash open price. Price returns to test it. Reaction = bounce (trend continues from test) or break through (direction change). Volume and delta at the test.",
    conditions: "Opening price hasn't been revisited yet. Clear initial move away from open. Return to test on declining momentum. Reaction with volume.",
    confluences: "VWAP proximity (VWAP is near opening price early in session), prior day close, overnight VPOC.",
    stopPlacement: "Through the opening price.",
    management: "If hold: target session extreme. If break: target measured move through open."
  },

  // ═══════════════════════════════════════════════
  // RARE / SPECIAL SITUATION SETUPS
  // ═══════════════════════════════════════════════
  {
    id: 71, name: "Short Squeeze Setup",
    time: "all-day", window: "Any",
    frequency: "<1x/week", occurrence: "Rare",
    winRate: "60–65%", rr: "3:1+", probability: "Medium when conditions met",
    type: "rare",
    bias: "Long",
    description: "Heavily shorted market/instrument starts to rally, forcing shorts to cover. The covering accelerates the rally, creating a feedback loop. Visible as accelerating price rise with increasing volume and aggressive buying delta.",
    parameters: "Extended prior downtrend. Positioning data shows heavy short interest. Rally begins on increasing volume. Accelerating price (each bar faster than the last). Buying delta surging.",
    conditions: "Known heavy short positioning. Catalyst for the squeeze (news, level break). Acceleration visible. Volume surging beyond normal.",
    confluences: "Short positioning data, catalyst, volume surge, delta acceleration, key resistance breaks.",
    stopPlacement: "Below the squeeze initiation swing low.",
    management: "Hold until acceleration stalls. These moves are violent and fast — trail tight once momentum slows."
  },
  {
    id: 72, name: "Liquidation Break",
    time: "all-day", window: "Any",
    frequency: "<1x/week", occurrence: "Rare",
    winRate: "55–60% (for the fade)", rr: "3:1+", probability: "Medium",
    type: "rare",
    bias: "Long (fading the break)",
    description: "Forced selling (margin calls, stop cascades) causes a waterfall decline that overshoots fair value. The break creates a V-bottom opportunity. Wait for volume climax and reversal signal before fading.",
    parameters: "Sharp decline (>2% in <30 min for indices). Volume climax (3x+ normal). Delta extremely negative then shift. Wide spread bar at low. Quick reversal candle. Typical during overnight flash crashes or news shocks.",
    conditions: "Decline is clearly forced/panicked (not orderly selling). Volume climax visible. Overshooting all reasonable support levels. Higher TF structure still intact. Quick reversal forming.",
    confluences: "Volume climax, delta shift, key level overshoot, higher TF support, extreme RSI.",
    stopPlacement: "Below the liquidation low (can be wide — size accordingly).",
    management: "Target 50–100% retrace of the liquidation move. Trail — V-bottoms can produce extended rallies."
  },
  {
    id: 73, name: "Globex Range Breakout (Pre-Cash)",
    time: "pre-market", window: "07:00–09:00",
    frequency: "3–4x/week", occurrence: "3–4/5 days",
    winRate: "55–60%", rr: "2:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "The overnight/Globex range sets up a breakout trade for the cash session. If the Globex range is narrow, expect expansion at the cash open. The breakout direction from the overnight range often defines the morning trend.",
    parameters: "Overnight range defined. Cash open breaks the overnight range. Volume confirms at the break. Direction aligns with overnight inventory and gap analysis.",
    conditions: "Overnight range is narrow (< average). Cash open provides the catalyst for the break. Volume surges at the break. No major level immediately blocking.",
    confluences: "Overnight range, gap direction, inventory analysis, volume at break.",
    stopPlacement: "Inside the overnight range (midpoint).",
    management: "Target 1x overnight range extension. Trail with 5-min structure."
  },
  {
    id: 74, name: "Spike and Ledge",
    time: "all-day", window: "Any",
    frequency: "1–2x/week", occurrence: "1–2/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "standard",
    bias: "Both",
    description: "Price spikes to a new level, then forms a ledge (tight consolidation) at the spike level. The ledge represents acceptance at the new price. Break of the ledge in the spike direction is a continuation trade.",
    parameters: "Sharp spike move to new level. Immediate consolidation (ledge) at the new level (3–5 tight bars). Ledge holds >50% of spike move. Volume declines during ledge. Break of ledge in spike direction with volume.",
    conditions: "Spike with conviction (volume). Ledge is tight (not wide rotation). Time at ledge < 30 min. Break of ledge has volume.",
    confluences: "Spike momentum, ledge = acceptance, volume confirmation, trend direction.",
    stopPlacement: "Below the ledge low (longs) or above ledge high (shorts).",
    management: "Target measured move (spike length from ledge). Trail with ledge structure."
  },
  {
    id: 75, name: "Island Reversal",
    time: "all-day", window: "Any",
    frequency: "<1x/week", occurrence: "Rare",
    winRate: "65–70%", rr: "3:1+", probability: "High when formed",
    type: "rare",
    bias: "Both",
    description: "Price gaps up, trades at the elevated level briefly, then gaps back down — leaving an 'island' of prices isolated by gaps on both sides. Powerful reversal signal because the trapped traders have no nearby levels to defend.",
    parameters: "Gap up to new level. Brief trading at the island level. Gap back down, leaving single prints/gaps on both sides. Volume confirms the reversal gap. The island is isolated.",
    conditions: "Two gaps required (up then down or vice versa). Island trading is brief (<1 hour typically). Reversal gap has volume. No fill of the reversal gap within the session.",
    confluences: "Two gaps, volume on reversal, trapped traders, key reversal level.",
    stopPlacement: "Above the island high (for short reversal) or below island low (for long reversal).",
    management: "Target pre-gap levels. These are powerful — hold with conviction."
  },
  {
    id: 76, name: "Midpoint Magnet (50% Rule)",
    time: "all-day", window: "Any",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "60–65%", rr: "1:1", probability: "High",
    type: "base-hit",
    bias: "Both",
    description: "The midpoint of any significant range (prior day range, current session range, overnight range, IB range) acts as a magnet. Price tends to trade through or react at the 50% level of significant ranges.",
    parameters: "Calculate midpoint of relevant ranges. Price approaching midpoint. Expect either a bounce/rejection or acceleration through. Volume behavior at midpoint determines reaction.",
    conditions: "Range is well-defined. Midpoint hasn't been tested yet. Price approaching with momentum. No stronger level overriding the midpoint.",
    confluences: "50% of prior day range, 50% of IB, 50% of overnight range, VWAP proximity.",
    stopPlacement: "Beyond the swing that initiated the move toward midpoint.",
    management: "If bounce: target range extreme. If break through: target opposite extreme."
  },
  {
    id: 77, name: "London Fix / Settlement Flow",
    time: "pre-us", window: "15:00–15:30 CET (varies)",
    frequency: "Daily", occurrence: "5/5 days for metals/FX affected instruments",
    winRate: "50–55%", rr: "1.5:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "Institutional flow related to the London fix (16:00 GMT for FX, 15:00 for metals) creates predictable directional pressure in the 30–60 min before the fix. Particularly affects SI (silver), gold-correlated instruments.",
    parameters: "Time approaching fix (30–60 min before). Directional flow in correlated instruments. Volume pattern consistent with fix-related activity. Institutional footprint on tape.",
    conditions: "Instruments correlated to fix (SI, metals). Fix time approaching. Flow is visible and consistent. No conflicting major news.",
    confluences: "Fix timing, institutional flow, correlation to metals, historical fix patterns.",
    stopPlacement: "Beyond the pre-fix range.",
    management: "Close position at or shortly after the fix. These are time-bound trades."
  },
  {
    id: 78, name: "DAX-ES Divergence / Convergence",
    time: "all-day", window: "Any (especially cross-session)",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "55–60%", rr: "1.5:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "When DAX and ES diverge significantly (one trending while the other ranges or reverses), expect convergence. The lagging instrument catches up to the leader, or the leader reverses. Trade the convergence.",
    parameters: "Divergence between DAX and ES performance (>0.3% gap intraday). Identify leader and lagger. Determine if the lagger will catch up or the leader will reverse. Volume and delta in both instruments.",
    conditions: "Significant intraday divergence. Historical correlation is strong. No instrument-specific catalyst causing the divergence. Time available for convergence.",
    confluences: "Historical correlation, beta relationship, sector flow, no instrument-specific news.",
    stopPlacement: "Beyond the current spread extreme.",
    management: "Target convergence (spread narrowing). Can trade as pairs or directional."
  },
  {
    id: 79, name: "End-of-Day MOC (Market-on-Close) Flow",
    time: "us-open", window: "16:30–17:30 CET (DAX close area)",
    frequency: "Daily", occurrence: "5/5 days",
    winRate: "50–55%", rr: "1:1", probability: "Medium",
    type: "standard",
    bias: "Both",
    description: "The last 30–60 min of the EU cash session sees MOC orders and portfolio rebalancing flows. This creates predictable volatility. The direction of the close often aligns with the overall session direction but can also see sharp reversals.",
    parameters: "Track MOC flow indicators. Volume increasing in final 30 min. Direction aligning with or against session trend. Institutional footprint visible.",
    conditions: "Approaching cash session close. Volume confirms directional flow. Session context determines expectation (trend days close at extreme, range days close at center).",
    confluences: "Session type (trend vs range), MOC indicators, volume pattern, institutional flow.",
    stopPlacement: "Tight stops — these are end-of-day trades with limited time.",
    management: "Close before cash close. No overnight holds from this setup."
  },
  {
    id: 80, name: "Overnight Level Reclaim",
    time: "eu-open", window: "09:00–09:30",
    frequency: "2–3x/week", occurrence: "2–3/5 days",
    winRate: "60–65%", rr: "2:1", probability: "Medium-High",
    type: "base-hit",
    bias: "Both",
    description: "Key overnight level (overnight high/low, Globex VPOC) that was lost during the overnight session gets reclaimed at the EU cash open. The reclaim shows that the cash session disagrees with the overnight move.",
    parameters: "Key overnight level identified. Cash open reclaims the level (breaks back above lost support or below lost resistance). Volume confirms the reclaim. Price holds the reclaimed level.",
    conditions: "Overnight lost a key level. Cash open disagrees. Reclaim is clean with volume. Level holds after reclaim.",
    confluences: "Overnight high/low, Globex VPOC, prior day levels, cash open strength.",
    stopPlacement: "Below the reclaimed level.",
    management: "Target next key level above/below. Reclaims show conviction — hold with trail."
  }
];

const TIME_GROUPS = [
  { id: "pre-market", label: "Pre-Market", time: "07:00–09:00", icon: "◐", color: "#5C6BC0" },
  { id: "eu-open", label: "EU Cash Open", time: "09:00–09:15", icon: "☀", color: "#EF6C00" },
  { id: "post-open", label: "Post-Open / IB", time: "09:15–10:00", icon: "▤", color: "#2E7D32" },
  { id: "mid-morning", label: "Mid-Morning", time: "10:00–11:30", icon: "↗", color: "#0277BD" },
  { id: "lunch", label: "EU Lunch / Quiet", time: "11:30–13:30", icon: "◇", color: "#78909C" },
  { id: "pre-us", label: "Pre-US Session", time: "13:30–15:30", icon: "⚡", color: "#AD1457" },
  { id: "us-open", label: "US Cash Open", time: "15:30–16:30", icon: "★", color: "#D84315" },
  { id: "all-day", label: "All-Day / Any Time", time: "Any", icon: "∞", color: "#6A1B9A" },
];

const TYPE_META = {
  "base-hit": { label: "Base Hit", color: "#2E7D32", bg: "#E8F5E9", desc: "Repeatable daily setup" },
  "standard": { label: "Standard", color: "#0277BD", bg: "#E1F5FE", desc: "Regular occurrence" },
  "high-value": { label: "High Value", color: "#E65100", bg: "#FFF3E0", desc: "Rare but high reward" },
  "rare": { label: "Rare", color: "#AD1457", bg: "#FCE4EC", desc: "Special situations" },
};

export default function TradingPlaybook() {
  const [search, setSearch] = useState("");
  const [activeTime, setActiveTime] = useState("all");
  const [activeType, setActiveType] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [bookmarks, setBookmarks] = useState(new Set());

  const filtered = useMemo(() => {
    return SETUPS.filter(s => {
      if (activeTime !== "all" && s.time !== activeTime) return false;
      if (activeType !== "all" && s.type !== activeType) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.parameters.toLowerCase().includes(q) ||
          s.confluences.toLowerCase().includes(q) ||
          s.conditions.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [search, activeTime, activeType]);

  const toggleBookmark = (id) => {
    setBookmarks(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const grouped = useMemo(() => {
    const groups = {};
    filtered.forEach(s => {
      if (!groups[s.time]) groups[s.time] = [];
      groups[s.time].push(s);
    });
    return groups;
  }, [filtered]);

  const timeOrder = TIME_GROUPS.map(t => t.id);

  return (
    <div style={{
      fontFamily: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace",
      background: "var(--bg, #0D1117)",
      color: "var(--text, #C9D1D9)",
      minHeight: "100vh",
      padding: "0",
    }}>
      <style>{`
        :root {
          --bg: #0D1117;
          --surface: #161B22;
          --surface2: #1C2333;
          --border: #30363D;
          --text: #C9D1D9;
          --text-dim: #8B949E;
          --accent: #58A6FF;
          --accent2: #F0883E;
        }
        @media (prefers-color-scheme: light) {
          :root {
            --bg: #F6F8FA;
            --surface: #FFFFFF;
            --surface2: #F0F2F5;
            --border: #D0D7DE;
            --text: #1F2328;
            --text-dim: #656D76;
            --accent: #0969DA;
            --accent2: #CF222E;
          }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input { font-family: inherit; }
        .pill { 
          display: inline-block; padding: 4px 10px; border-radius: 12px; 
          font-size: 11px; font-weight: 600; letter-spacing: 0.5px; 
          text-transform: uppercase; white-space: nowrap;
        }
        .card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          margin-bottom: 8px;
          transition: all 0.15s ease;
          cursor: pointer;
        }
        .card:hover { border-color: var(--accent); }
        .card-header {
          padding: 14px 16px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .card-body {
          padding: 0 16px 16px;
          border-top: 1px solid var(--border);
          margin-top: 0;
          padding-top: 14px;
        }
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
          gap: 8px;
          margin-bottom: 14px;
        }
        .stat-box {
          background: var(--surface2);
          border-radius: 6px;
          padding: 8px 10px;
        }
        .stat-label { font-size: 10px; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.5px; }
        .stat-value { font-size: 13px; font-weight: 600; margin-top: 2px; }
        .section-title {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: var(--accent);
          margin: 12px 0 6px;
          font-weight: 600;
        }
        .section-text {
          font-size: 12.5px;
          line-height: 1.6;
          color: var(--text);
        }
        .time-bar {
          display: flex;
          gap: 4px;
          overflow-x: auto;
          padding: 8px 0;
          scrollbar-width: none;
        }
        .time-bar::-webkit-scrollbar { display: none; }
        .time-btn {
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--text-dim);
          font-size: 11px;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.15s;
        }
        .time-btn.active {
          background: var(--accent);
          color: #fff;
          border-color: var(--accent);
        }
        .type-bar { display: flex; gap: 4px; flex-wrap: wrap; padding: 4px 0 8px; }
        .group-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 16px 0 8px;
          border-bottom: 2px solid var(--border);
          margin-bottom: 10px;
        }
        .group-icon {
          width: 32px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 8px;
          font-size: 16px;
        }
        .bookmark-btn {
          background: none; border: none; cursor: pointer; 
          font-size: 16px; padding: 2px 4px; line-height: 1;
          opacity: 0.4; transition: opacity 0.15s;
        }
        .bookmark-btn.active, .bookmark-btn:hover { opacity: 1; }
        .setup-name {
          font-size: 14px; font-weight: 600; color: var(--text); flex: 1;
        }
        .counter {
          font-size: 11px; color: var(--text-dim); padding: 3px 8px;
          background: var(--surface2); border-radius: 10px;
        }
        .search-wrap {
          position: relative;
        }
        .search-wrap input {
          width: 100%;
          padding: 10px 14px 10px 36px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text);
          font-size: 13px;
          outline: none;
        }
        .search-wrap input:focus { border-color: var(--accent); }
        .search-icon {
          position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
          color: var(--text-dim); font-size: 14px;
        }
        .header-bar {
          background: var(--surface);
          border-bottom: 1px solid var(--border);
          padding: 20px 16px 12px;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .title-row {
          display: flex; align-items: baseline; gap: 10px; margin-bottom: 12px;
        }
        .main-title {
          font-size: 18px; font-weight: 700; color: var(--text);
          letter-spacing: -0.5px;
        }
        .subtitle {
          font-size: 11px; color: var(--text-dim);
        }
        .content { padding: 8px 16px 40px; max-width: 900px; margin: 0 auto; }
        .expand-arrow { 
          color: var(--text-dim); font-size: 12px; transition: transform 0.15s;
          margin-left: auto; padding: 0 4px;
        }
        .bias-tag {
          font-size: 10px; padding: 2px 6px; border-radius: 4px;
          font-weight: 600; letter-spacing: 0.3px;
        }
      `}</style>

      <div className="header-bar">
        <div className="title-row">
          <span className="main-title">Trading Playbook</span>
          <span className="subtitle">CET (Stockholm) · {SETUPS.length} setups · {filtered.length} shown</span>
        </div>
        <div className="search-wrap">
          <span className="search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search setups, conditions, confluences..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="time-bar">
          <button
            className={`time-btn ${activeTime === "all" ? "active" : ""}`}
            onClick={() => setActiveTime("all")}
          >All Times</button>
          {TIME_GROUPS.map(t => (
            <button
              key={t.id}
              className={`time-btn ${activeTime === t.id ? "active" : ""}`}
              onClick={() => setActiveTime(activeTime === t.id ? "all" : t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <div className="type-bar">
          <button
            className={`time-btn ${activeType === "all" ? "active" : ""}`}
            onClick={() => setActiveType("all")}
            style={{ fontSize: 10 }}
          >All Types</button>
          {Object.entries(TYPE_META).map(([k, v]) => (
            <button
              key={k}
              className={`time-btn ${activeType === k ? "active" : ""}`}
              onClick={() => setActiveType(activeType === k ? "all" : k)}
              style={{ fontSize: 10, borderColor: activeType === k ? v.color : undefined, color: activeType === k ? "#fff" : undefined, background: activeType === k ? v.color : undefined }}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div className="content">
        {timeOrder.filter(tid => grouped[tid]).map(tid => {
          const tg = TIME_GROUPS.find(t => t.id === tid);
          const setups = grouped[tid];
          return (
            <div key={tid}>
              <div className="group-header">
                <div className="group-icon" style={{ background: tg.color + "22", color: tg.color }}>
                  {tg.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{tg.label}</div>
                  <div style={{ fontSize: 11, color: "var(--text-dim)" }}>{tg.time} CET</div>
                </div>
                <span className="counter">{setups.length}</span>
              </div>

              {setups.map(s => {
                const tm = TYPE_META[s.type];
                const isExpanded = expandedId === s.id;
                return (
                  <div className="card" key={s.id}>
                    <div className="card-header" onClick={() => setExpandedId(isExpanded ? null : s.id)}>
                      <button
                        className={`bookmark-btn ${bookmarks.has(s.id) ? "active" : ""}`}
                        onClick={e => { e.stopPropagation(); toggleBookmark(s.id); }}
                      >
                        {bookmarks.has(s.id) ? "★" : "☆"}
                      </button>
                      <span className="setup-name">{s.name}</span>
                      <span className="pill" style={{ background: tm.bg, color: tm.color }}>{tm.label}</span>
                      {s.bias && (
                        <span className="bias-tag" style={{
                          background: s.bias === "Long" ? "#1B5E2015" : s.bias === "Short" ? "#B71C1C15" : "#0D47A115",
                          color: s.bias === "Long" ? "#2E7D32" : s.bias === "Short" ? "#C62828" : "#1565C0"
                        }}>
                          {s.bias === "Both" ? "↕" : s.bias === "Long" ? "↑" : "↓"} {s.bias}
                        </span>
                      )}
                      <span className="expand-arrow" style={{ transform: isExpanded ? "rotate(90deg)" : "none" }}>▶</span>
                    </div>

                    {isExpanded && (
                      <div className="card-body">
                        <div className="section-text" style={{ marginBottom: 14 }}>{s.description}</div>

                        <div className="stat-grid">
                          <div className="stat-box">
                            <div className="stat-label">Frequency</div>
                            <div className="stat-value">{s.frequency}</div>
                          </div>
                          <div className="stat-box">
                            <div className="stat-label">Occurrence</div>
                            <div className="stat-value">{s.occurrence}</div>
                          </div>
                          <div className="stat-box">
                            <div className="stat-label">Win Rate</div>
                            <div className="stat-value" style={{ color: "#2E7D32" }}>{s.winRate}</div>
                          </div>
                          <div className="stat-box">
                            <div className="stat-label">Risk:Reward</div>
                            <div className="stat-value" style={{ color: "var(--accent2)" }}>{s.rr}</div>
                          </div>
                          <div className="stat-box">
                            <div className="stat-label">Probability</div>
                            <div className="stat-value">{s.probability}</div>
                          </div>
                          <div className="stat-box">
                            <div className="stat-label">Window</div>
                            <div className="stat-value">{s.window}</div>
                          </div>
                        </div>

                        <div className="section-title">Parameters</div>
                        <div className="section-text">{s.parameters}</div>

                        <div className="section-title">Conditions</div>
                        <div className="section-text">{s.conditions}</div>

                        <div className="section-title">Confluences</div>
                        <div className="section-text">{s.confluences}</div>

                        <div className="section-title">Stop Placement</div>
                        <div className="section-text">{s.stopPlacement}</div>

                        <div className="section-title">Trade Management</div>
                        <div className="section-text">{s.management}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: 40, color: "var(--text-dim)" }}>
            No setups match your filters. Try broadening your search.
          </div>
        )}
      </div>
    </div>
  );
}
