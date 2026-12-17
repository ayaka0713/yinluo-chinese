// --- 格式化實際用時（如 "12分30秒"） ---
function formatActualTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}分${String(s).padStart(2, "0")}秒`;
}

// --- 建立對齊《吟珞私中自動戰情表》的 payload ---
function buildGasPayload() {
  const wrongListText =
    session.wrongDetails && session.wrongDetails.length > 0
      ? session.wrongDetails.join("；")
      : "全對無錯題";

  return {
    subject: "國語",
    title: "科舉大富翁（W05）",
    estMinutes: Number(session.estMinutes) || 15,
    actualTime: formatActualTime(elapsedSeconds),
    firstScore: session.firstScoreText || `${session.firstCorrectCount || 0}/${session.totalCount || 0}`,
    retryScore: session.retryScoreText || "已完成詳解檢核",
    wrongList: wrongListText,
    distractions: Number(session.distractions) || 0
  };
}

// --- 送出戰績與錯題（含 isSubmitted 防重複送出鎖） ---
async function sendResultsToGAS(triggerBtn) {
  if (isSubmitted) {
    console.log("已送出過，略過重複請求");
    return;
  }
  isSubmitted = true; // 立即上鎖，避免連點或自動+手動重複觸發

  if (window.quizTimer) {
    clearInterval(window.quizTimer);
    window.quizTimer = null;
  }
  if (triggerBtn) {
    triggerBtn.disabled = true;
    triggerBtn.textContent = "已送出結案中…";
  }

  const payload = buildGasPayload();

  try {
    // 使用 URLSearchParams 搭配 POST，相容 Apps Script 的 e.parameter 與 e.postData
    const formParams = new URLSearchParams();
    Object.entries(payload).forEach(([k, v]) => formParams.append(k, String(v)));

    await fetch(GAS_ENDPOINT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: formParams.toString()
    });

    if (triggerBtn) {
      triggerBtn.textContent = "✅ 已寫入戰情表";
    }
  } catch (err) {
    console.error("送出失敗，解除鎖定以便重試：", err);
    isSubmitted = false;
    if (triggerBtn) {
      triggerBtn.disabled = false;
      triggerBtn.textContent = "⚠️ 重試結案領獎";
    }
  }
}