// Pure 4-axis spectrum to 7-dim role projection, alignment, and dual-class selection engine.

const qsAxisIndex = { EI: 0, SN: 1, TF: 2, JP: 3 };
const qsAxes = [["E", "E", "I"], ["N", "N", "S"], ["F", "F", "T"], ["J", "J", "P"]];
const qsTieKeys = ["q24", "q21", "q22"];

function qsClamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function qsResolveAxisPole(axisIdx, axisVal, tieRoles, roleWeights) {
  const [, pos, neg] = qsAxes[axisIdx];
  if (axisVal > 0) return pos;
  if (axisVal < 0) return neg;

  // Skip neutral (0) weights so tie cascade falls through Q24 -> Q21 -> Q22 -> positive pole.
  for (const roleId of tieRoles) {
    const w = roleId && roleWeights[roleId] ? roleWeights[roleId][axisIdx] : 0;
    if (w > 0) return pos;
    if (w < 0) return neg;
  }
  return pos;
}

function qsBuildTraitProfile(axesVec, tieRoles, roleWeights) {
  const axes = {};
  const pct = {};
  const balancedAxes = [];
  let code = "";

  qsAxes.forEach(([key], idx) => {
    const x = axesVec[idx] === 0 ? 0 : axesVec[idx];
    axes[key] = x;
    pct[key] = Math.round(50 + 40 * x) || 0;
    if (x === 0) balancedAxes.push(key);
    code += qsResolveAxisPole(idx, x, tieRoles, roleWeights);
  });
  return { code, axes, pct, balancedAxes };
}

function qsScoreRoles(roleOrder, axesVec, roleBonus, model) {
  const scores = {};
  for (const roleId of roleOrder) {
    const w = model.roleWeights[roleId];
    const dot = w[0] * axesVec[0] + w[1] * axesVec[1] + w[2] * axesVec[2] + w[3] * axesVec[3];
    const raw = Math.round(model.baseScore + model.axisSpan * (dot / 2) + (roleBonus[roleId] || 0));
    scores[roleId] = qsClamp(raw, model.minScore, model.maxScore);
  }
  return scores;
}

function qsRankRoles(roleOrder, scores, tieRoles) {
  return [...roleOrder].sort((a, b) => {
    if (scores[b] !== scores[a]) return scores[b] - scores[a];
    for (const roleId of tieRoles) {
      if (a === roleId) return -1;
      if (b === roleId) return 1;
    }
    return roleOrder.indexOf(a) - roleOrder.indexOf(b);
  });
}

function qsTieBreakSource(top1, diff, tieRoles) {
  if (diff !== 0) return null;
  const idx = tieRoles.indexOf(top1);
  return idx >= 0 ? qsTieKeys[idx] : "default";
}

function qsComputeAlignment(axes, q23Order, q23Drive, threshold) {
  const orderScore = (-2.0 * axes.J + q23Order) || 0;
  const driveScore = (1.5 * axes.F + q23Drive - (axes.F < 0 && axes.N > 0 ? 0.5 : 0)) || 0;
  const col = orderScore <= -threshold ? "lawful" : orderScore >= threshold ? "chaotic" : "neutral";
  const row = driveScore >= threshold ? "benevolent" : driveScore <= -threshold ? "maverick" : "pragmatic";
  return { orderScore, driveScore, alignKey: `${col}_${row}` };
}

function qsBuildV2Result(axesVec, roleBonus, q23Order, q23Drive, tieRoles, data) {
  const { roleOrder, quizModel } = data;
  const traitProfile = qsBuildTraitProfile(axesVec, tieRoles, quizModel.roleWeights);
  const scores = qsScoreRoles(roleOrder, axesVec, roleBonus, quizModel);
  const rawRanked = qsRankRoles(roleOrder, scores, tieRoles);
  const candidates = [rawRanked[0], rawRanked[1]];
  const diff = scores[candidates[0]] - scores[candidates[1]];

  return {
    version: 2,
    scores,
    rawRanked,
    candidates,
    chosenRoleId: null,
    ranked: [...rawRanked],
    primaryId: candidates[0],
    secondId: candidates[1],
    subRoleId: diff <= quizModel.subRoleMaxDiff ? candidates[1] : null,
    diff,
    tieBreakSource: qsTieBreakSource(candidates[0], diff, tieRoles),
    traitProfile,
    ...qsComputeAlignment(traitProfile.axes, q23Order, q23Drive, quizModel.alignmentThreshold)
  };
}

/** Evaluate 24-question v2 answers into 4-axis spectrum, 7-dim scores, Top-2 candidates, and alignment. */
export function evaluateQuizV2(answersMap, data) {
  const ans = answersMap || {};
  const { roleOrder, questions, quizModel } = data;
  const axisSums = [0, 0, 0, 0];
  const roleBonus = Object.fromEntries(roleOrder.map((r) => [r, 0]));
  let q21Role = null, q22Role = null, q24Role = null;
  let q23Order = 0, q23Drive = 0;

  for (const q of questions) {
    const raw = ans[q.id];
    if (q.type === "axis_scale") {
      const idx = qsAxisIndex[q.axis];
      if (idx !== undefined && raw !== undefined && raw !== null && raw !== "") {
        const num = Number(raw);
        if (Number.isFinite(num)) axisSums[idx] += num;
      }
      continue;
    }
    const opt = q.options?.find((o) => o.key === raw);
    if (!opt) continue;
    if (q.type === "align_choice") {
      q23Order += opt.order;
      q23Drive += opt.drive;
    } else if (q.type === "role_chip" || q.type === "boss_role") {
      roleBonus[opt.role] = (roleBonus[opt.role] || 0) + (q.bonus || 0);
      if (q.id === 21) q21Role = opt.role;
      else if (q.id === 22) q22Role = opt.role;
      else if (q.id === 24 || q.type === "boss_role") q24Role = opt.role;
    }
  }

  const maxRaw = quizModel.maxAxisRaw || 10;
  const axesVec = axisSums.map((s) => qsClamp(s / maxRaw, -1, 1));
  return qsBuildV2Result(axesVec, roleBonus, q23Order, q23Drive, [q24Role, q21Role, q22Role], data);
}

/** Return a new quizResult reflecting the player's Top-2 candidate pick without mutating scores or rawRanked. */
export function applyCandidateSelection(quizResult, chosenRoleId, data) {
  const candidates = quizResult.candidates || quizResult.rawRanked.slice(0, 2);
  const chosen = candidates.includes(chosenRoleId) ? chosenRoleId : candidates[0];
  const otherCandidate = candidates.find((r) => r !== chosen) ?? candidates[1];
  const rawRanked = quizResult.rawRanked || quizResult.ranked;
  const maxDiff = data?.quizModel?.subRoleMaxDiff ?? 8;
  const diff = typeof quizResult.diff === "number"
    ? quizResult.diff
    : (quizResult.scores?.[candidates[0]] ?? 0) - (quizResult.scores?.[candidates[1]] ?? 0);
  const ranked = [chosen, otherCandidate, ...rawRanked.filter((r) => r !== chosen && r !== otherCandidate)];

  return {
    ...quizResult,
    chosenRoleId: chosen,
    primaryId: chosen,
    secondId: otherCandidate,
    subRoleId: diff <= maxDiff ? otherCandidate : null,
    ranked
  };
}

/** Synthesize a deterministic v2 quizResult showcasing the requested role from quizModel signs. */
export function buildDemoQuizResult(roleId, data) {
  const { roleOrder, questions, quizModel } = data;
  const targetRole = roleOrder.includes(roleId) ? roleId : roleOrder[0];
  const w = quizModel.roleWeights[targetRole];
  const axesVec = w.map((v) => (v >= 0 ? 0.8 : -0.8));
  const totalBonus = Array.isArray(questions)
    ? questions.reduce((sum, q) => sum + (q.bonus || 0), 0) || 24
    : 24;
  const roleBonus = Object.fromEntries(roleOrder.map((r) => [r, r === targetRole ? totalBonus : 0]));
  const q23Order = w[3] >= 0 ? -1.5 : 1.5;
  const q23Drive = w[2] >= 0 ? 1.5 : -2.0;
  const base = qsBuildV2Result(axesVec, roleBonus, q23Order, q23Drive, [targetRole, targetRole, targetRole], data);
  return applyCandidateSelection(base, targetRole, data);
}
