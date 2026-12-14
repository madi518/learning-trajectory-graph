(() => {
  "use strict";

  const topics = [
    { id: "algebra", name: "Алгебра негіздері", group: "Алгебра және анализ", x: 45, y: 75 },
    { id: "linear", name: "Сызықтық теңдеулер", group: "Алгебра және анализ", x: 245, y: 28 },
    { id: "powers", name: "Дәрежелер мен түбірлер", group: "Алгебра және анализ", x: 245, y: 122 },
    { id: "quadratic", name: "Квадрат теңдеулер", group: "Алгебра және анализ", x: 445, y: 75 },
    { id: "functions", name: "Функциялар", group: "Алгебра және анализ", x: 645, y: 75 },
    { id: "graph", name: "Функция графигі", group: "Алгебра және анализ", x: 845, y: 28 },
    { id: "limit", name: "Функция шегі", group: "Алгебра және анализ", x: 845, y: 122 },
    { id: "derivative", name: "Туынды", group: "Алгебра және анализ", x: 1045, y: 165 },
    { id: "investigation", name: "Функцияны зерттеу", group: "Алгебра және анализ", x: 1245, y: 75 },
    { id: "trig", name: "Тригонометрия негіздері", group: "Тригонометрия", x: 645, y: 285 },
    { id: "trigFunctions", name: "Тригонометриялық функциялар", group: "Тригонометрия", x: 845, y: 285 },
    { id: "geometry", name: "Геометрия негіздері", group: "Геометрия", x: 45, y: 340 },
    { id: "vectors", name: "Векторлар", group: "Геометрия", x: 245, y: 340 },
    { id: "dot", name: "Скаляр көбейтінді", group: "Геометрия", x: 445, y: 340 }
  ];

  // A -> B means A should be learned before B.
  const edges = [
    ["algebra", "linear"], ["algebra", "powers"],
    ["linear", "quadratic"], ["powers", "quadratic"],
    ["quadratic", "functions"], ["functions", "graph"],
    ["functions", "limit"], ["graph", "investigation"],
    ["limit", "derivative"], ["trig", "trigFunctions"],
    ["trigFunctions", "derivative"], ["derivative", "investigation"],
    ["geometry", "vectors"], ["vectors", "dot"]
  ];

  const topicById = new Map(topics.map(topic => [topic.id, topic]));
  const adjacency = new Map(topics.map(topic => [topic.id, []]));
  const reverse = new Map(topics.map(topic => [topic.id, []]));
  edges.forEach(([from, to]) => {
    adjacency.get(from).push(to);
    reverse.get(to).push(from);
  });

  const checklist = document.getElementById("topicChecklist");
  const goalSelect = document.getElementById("goalSelect");
  const learningSteps = document.getElementById("learningSteps");
  const progressText = document.getElementById("progressText");
  const progressCaption = document.getElementById("progressCaption");
  const progressBar = document.getElementById("progressBar");
  const nextStep = document.getElementById("nextStep");
  const pathEmpty = document.getElementById("pathEmpty");
  const graphSvg = document.getElementById("topicGraph");
  const storageKey = "oku-zholy-completed-v1";

  function readCompleted() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return new Set(Array.isArray(saved) ? saved.filter(id => topicById.has(id)) : []);
    } catch {
      return new Set();
    }
  }

  let completed = readCompleted();

  function saveCompleted() {
    try { localStorage.setItem(storageKey, JSON.stringify([...completed])); }
    catch { /* The app remains usable if browser storage is unavailable. */ }
  }

  function renderChecklist() {
    checklist.replaceChildren();
    const groups = [...new Set(topics.map(topic => topic.group))];
    groups.forEach(group => {
      const section = document.createElement("section");
      const heading = document.createElement("p");
      heading.className = "topic-group-title";
      heading.textContent = group;
      section.append(heading);

      topics.filter(topic => topic.group === group).forEach(topic => {
        const label = document.createElement("label");
        label.className = "topic-option";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = completed.has(topic.id);
        input.dataset.topic = topic.id;
        input.addEventListener("change", () => {
          if (input.checked) completed.add(topic.id);
          else completed.delete(topic.id);
          saveCompleted();
          updatePlan();
        });
        const text = document.createElement("span");
        text.textContent = topic.name;
        label.append(input, text);
        section.append(label);
      });
      checklist.append(section);
    });
    document.getElementById("knownCount").textContent = completed.size + " тақырып белгіленді";
  }

  function renderGoalOptions() {
    topics.forEach(topic => {
      const option = document.createElement("option");
      option.value = topic.id;
      option.textContent = topic.name;
      goalSelect.append(option);
    });
    goalSelect.value = "investigation";
  }

  function getRequiredTopics(goalId) {
    const required = new Set();
    const stack = [goalId];
    while (stack.length) {
      const current = stack.pop();
      if (required.has(current)) continue;
      required.add(current);
      reverse.get(current).forEach(previous => stack.push(previous));
    }
    return required;
  }

  function topologicalOrder(required) {
    const indegree = new Map([...required].map(id => [id, 0]));
    edges.forEach(([from, to]) => {
      if (required.has(from) && required.has(to)) indegree.set(to, indegree.get(to) + 1);
    });
    const queue = [...required].filter(id => indegree.get(id) === 0);
    const order = [];
    while (queue.length) {
      const current = queue.shift();
      order.push(current);
      adjacency.get(current).forEach(next => {
        if (!required.has(next)) return;
        indegree.set(next, indegree.get(next) - 1);
        if (indegree.get(next) === 0) queue.push(next);
      });
    }
    if (order.length !== required.size) throw new Error("Графта цикл анықталды. Оқу ретін құру мүмкін емес.");
    return order;
  }

  function shortestRootPath(required, goalId) {
    const indegree = new Map([...required].map(id => [id, 0]));
    edges.forEach(([from, to]) => {
      if (required.has(from) && required.has(to)) indegree.set(to, indegree.get(to) + 1);
    });
    const roots = [...required].filter(id => indegree.get(id) === 0);
    let best = null;
    roots.forEach(root => {
      const queue = [root];
      const parent = new Map([[root, null]]);
      let found = false;
      for (let i = 0; i < queue.length && !found; i++) {
        const current = queue[i];
        if (current === goalId) { found = true; break; }
        adjacency.get(current).forEach(next => {
          if (required.has(next) && !parent.has(next)) {
            parent.set(next, current);
            queue.push(next);
          }
        });
      }
      if (found) {
        const path = [];
        let current = goalId;
        while (current !== null) {
          path.unshift(current);
          current = parent.get(current);
        }
        if (!best || path.length < best.length) best = path;
      }
    });
    return best || [goalId];
  }

  function renderPlan(order, goalId, required) {
    const completedRequired = [...required].filter(id => completed.has(id)).length;
    const percentage = Math.round((completedRequired / required.size) * 100);
    progressText.textContent = percentage + "%";
    progressCaption.textContent = completedRequired + " / " + required.size + " тақырып меңгерілген";
    progressBar.style.width = percentage + "%";

    const remaining = order.filter(id => !completed.has(id));
    nextStep.replaceChildren();
    if (remaining.length) {
      const copy = document.createElement("div");
      const label = document.createElement("span");
      label.className = "next-label";
      label.textContent = "КЕЛЕСІ ҚАДАМ";
      const title = document.createElement("strong");
      title.textContent = topicById.get(remaining[0]).name;
      copy.append(label, title);
      const index = document.createElement("span");
      index.className = "next-index";
      index.textContent = "1 / " + remaining.length;
      nextStep.append(copy, index);
      nextStep.hidden = false;
    } else {
      nextStep.hidden = true;
    }

    learningSteps.replaceChildren();
    remaining.forEach((id, index) => {
      const li = document.createElement("li");
      if (index === 0) li.classList.add("is-next");
      const marker = document.createElement("span");
      marker.className = "step-check";
      marker.textContent = index === 0 ? "→" : String(index + 1);
      const label = document.createElement("span");
      label.textContent = topicById.get(id).name;
      li.append(marker, label);
      learningSteps.append(li);
    });
    order.filter(id => completed.has(id)).forEach(id => {
      const li = document.createElement("li");
      li.className = "completed";
      const marker = document.createElement("span");
      marker.className = "step-check";
      marker.textContent = "✓";
      const label = document.createElement("span");
      label.textContent = topicById.get(id).name;
      li.append(marker, label);
      learningSteps.append(li);
    });

    pathEmpty.hidden = remaining.length !== 0;
    if (!remaining.length) {
      pathEmpty.textContent = "Бұл мақсатқа қажет барлық тақырыпты белгілеп қойғансың. Керемет!";
    }
    document.getElementById("planStatus").textContent = "Есептелді";
    document.getElementById("planStatus").classList.toggle("complete", remaining.length === 0);
  }

  function svgElement(name, attrs = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  function drawGraph(required = new Set(), goalId = goalSelect.value) {
    graphSvg.replaceChildren();
    const defs = svgElement("defs");
    const marker = svgElement("marker", {
      id: "arrow", viewBox: "0 0 10 10", refX: "8", refY: "5",
      markerWidth: "5", markerHeight: "5", orient: "auto-start-reverse"
    });
    marker.append(svgElement("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: "#aab8b6" }));
    defs.append(marker);
    graphSvg.append(defs);

    edges.forEach(([from, to]) => {
      const a = topicById.get(from);
      const b = topicById.get(to);
      const x1 = a.x + 150;
      const y1 = a.y + 28;
      const x2 = b.x;
      const y2 = b.y + 28;
      const middle = (x1 + x2) / 2;
      const path = svgElement("path", {
        d: `M ${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2 - 7} ${y2}`,
        class: "edge" + (required.has(from) && required.has(to) ? " relevant" : "")
      });
      graphSvg.append(path);
    });

    topics.forEach(topic => {
      let state = "muted";
      if (completed.has(topic.id)) state = "done";
      else if (topic.id === goalId) state = "goal";
      else if (required.has(topic.id)) state = "needed";

      const group = svgElement("g", {
        class: "graph-node " + state,
        tabindex: "0",
        role: "img",
        "aria-label": topic.name + (state === "done" ? ", меңгерілген" : state === "needed" ? ", оқу керек" : state === "goal" ? ", мақсат" : "")
      });
      group.append(svgElement("rect", { x: topic.x, y: topic.y, width: 150, height: 56, rx: 9 }));
      const text = svgElement("text", { x: topic.x + 75, y: topic.y + 23 });
      const words = topic.name.split(" ");
      let line = "";
      const lines = [];
      words.forEach(word => {
        if ((line + " " + word).trim().length > 19 && line) {
          lines.push(line);
          line = word;
        } else line = (line + " " + word).trim();
      });
      if (line) lines.push(line);
      lines.slice(0, 2).forEach((part, index) => {
        const span = svgElement("tspan", { x: topic.x + 75, dy: index === 0 ? (lines.length > 1 ? "-3" : "4") : "14" });
        span.textContent = part;
        text.append(span);
      });
      group.append(text);
      group.addEventListener("click", () => {
        goalSelect.value = topic.id;
        updatePlan();
        document.getElementById("planner").scrollIntoView({ behavior: "smooth", block: "start" });
      });
      group.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          group.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        }
      });
      graphSvg.append(group);
    });
  }

  function updatePlan() {
    document.querySelectorAll("[data-topic]").forEach(input => {
      input.checked = completed.has(input.dataset.topic);
    });
    document.getElementById("knownCount").textContent = completed.size + " тақырып белгіленді";
    const goalId = goalSelect.value;
    const required = getRequiredTopics(goalId);
    try {
      const order = topologicalOrder(required);
      renderPlan(order, goalId, required);
      const path = shortestRootPath(required, goalId);
      const pathText = path.map(id => topicById.get(id).name).join(" → ");
      document.getElementById("planStatus").title = "BFS: " + pathText;
      drawGraph(required, goalId);
    } catch (error) {
      learningSteps.replaceChildren();
      nextStep.textContent = error.message;
      pathEmpty.hidden = true;
      drawGraph(required, goalId);
    }
  }

  document.getElementById("clearKnown").addEventListener("click", () => {
    completed.clear();
    saveCompleted();
    renderChecklist();
    updatePlan();
  });
  document.getElementById("buildPlan").addEventListener("click", updatePlan);
  goalSelect.addEventListener("change", updatePlan);

  renderChecklist();
  renderGoalOptions();
  updatePlan();
})();
