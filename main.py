"""Graph-based learning trajectory demo for an 11th-grade project.

The graph stores prerequisite relationships:
    topic A -> topic B means A should be learned before B.

Only Python's standard library is used.
"""

from collections import deque
from copy import deepcopy
from typing import Dict, List, Optional

Graph = Dict[str, List[str]]


COURSE_GRAPH: Graph = {
    "Алгебра негіздері": ["Сызықтық теңдеулер", "Дәрежелер мен түбірлер"],
    "Сызықтық теңдеулер": ["Квадрат теңдеулер"],
    "Дәрежелер мен түбірлер": ["Квадрат теңдеулер"],
    "Квадрат теңдеулер": ["Функциялар"],
    "Функциялар": ["Функция графигі", "Функция шегі"],
    "Функция графигі": ["Функцияны зерттеу"],
    "Функция шегі": ["Туынды"],
    "Тригонометрия негіздері": ["Тригонометриялық функциялар"],
    "Тригонометриялық функциялар": ["Туынды"],
    "Туынды": ["Функцияны зерттеу"],
    "Функцияны зерттеу": [],
    "Геометрия негіздері": ["Векторлар"],
    "Векторлар": ["Скаляр көбейтінді"],
    "Скаляр көбейтінді": [],
}


class CycleError(ValueError):
    """Raised when prerequisite links contain a directed cycle."""

    def __init__(self, cycle: List[str]) -> None:
        self.cycle = cycle
        super().__init__("Цикл табылды: " + " -> ".join(cycle))


def validate_graph(graph: Graph) -> None:
    """Check that every edge points to a vertex present in the graph."""
    for topic, next_topics in graph.items():
        for next_topic in next_topics:
            if next_topic not in graph:
                raise ValueError(
                    f"'{topic}' төбесінен '{next_topic}' төбесіне байланыс бар, "
                    "бірақ екінші тақырып графта анықталмаған."
                )


def count_edges(graph: Graph) -> int:
    """Return the number of directed edges."""
    return sum(len(neighbors) for neighbors in graph.values())


def bfs_shortest_path(graph: Graph, start: str, target: str) -> Optional[List[str]]:
    """Find a path with the fewest edges using Breadth-First Search (BFS).

    BFS is useful here for showing the shortest chain of prerequisite links
    between two topics. It does not produce the complete learning order.
    """
    validate_graph(graph)
    if start not in graph:
        raise ValueError(f"Бастапқы тақырып графта жоқ: {start}")
    if target not in graph:
        raise ValueError(f"Соңғы тақырып графта жоқ: {target}")

    queue = deque([start])
    visited = {start}
    parent: Dict[str, Optional[str]] = {start: None}

    while queue:
        current = queue.popleft()
        if current == target:
            break

        for neighbor in graph[current]:
            if neighbor not in visited:
                visited.add(neighbor)
                parent[neighbor] = current
                queue.append(neighbor)

    if target not in parent:
        return None

    path: List[str] = []
    current: Optional[str] = target
    while current is not None:
        path.append(current)
        current = parent[current]

    return list(reversed(path))


def topological_sort_dfs(graph: Graph) -> List[str]:
    """Return a valid learning order using DFS topological sorting.

    If a cycle exists, the prerequisites contradict one another, so a valid
    learning order cannot be produced. The cycle is included in CycleError.
    """
    validate_graph(graph)

    visited = set()
    active = set()
    current_path: List[str] = []
    order: List[str] = []

    def visit(topic: str) -> None:
        if topic in active:
            cycle_start = current_path.index(topic)
            cycle = current_path[cycle_start:] + [topic]
            raise CycleError(cycle)

        if topic in visited:
            return

        active.add(topic)
        current_path.append(topic)

        for neighbor in graph[topic]:
            visit(neighbor)

        current_path.pop()
        active.remove(topic)
        visited.add(topic)
        order.append(topic)

    for topic in graph:
        if topic not in visited:
            visit(topic)

    return list(reversed(order))


def print_graph(graph: Graph) -> None:
    """Print the adjacency-list representation of the graph."""
    print("\nГРАФТЫҢ СЫБАЙЛАСТЫҚ ТІЗІМІ")
    for topic, neighbors in graph.items():
        destinations = ", ".join(neighbors) if neighbors else "—"
        print(f"• {topic} -> {destinations}")


def run_demo() -> None:
    """Run a repeatable demonstration suitable for a project presentation."""
    graph = deepcopy(COURSE_GRAPH)
    vertices = len(graph)
    edges = count_edges(graph)

    print("=" * 68)
    print("ГРАФТАР ТЕОРИЯСЫ: ОҚУШЫНЫҢ ЖЕКЕ ОҚУ ТРАЕКТОРИЯСЫ")
    print("=" * 68)
    print(f"Төбелер саны (V): {vertices}")
    print(f"Бағытталған қабырғалар саны (E): {edges}")
    print("Бағыттың мағынасы: бірінші тақырыпты екіншісінен бұрын оқу керек.")

    print_graph(graph)

    print("\n1) DFS АРҚЫЛЫ ТОПОLOGИЯЛЫҚ СҰРЫПТАУ")
    try:
        learning_order = topological_sort_dfs(graph)
        for number, topic in enumerate(learning_order, start=1):
            print(f"{number:2}. {topic}")
        print("Нәтиже: цикл жоқ, оқу реті құрыла алады.")
    except CycleError as error:
        print(error)

    print("\n2) BFS АРҚЫЛЫ ЕҢ ҚЫСҚА ТӘУЕЛДІЛІК ЖОЛЫ")
    start = "Алгебра негіздері"
    target = "Функцияны зерттеу"
    path = bfs_shortest_path(graph, start, target)
    if path:
        print(" -> ".join(path))
        print(f"Қабырғалар саны: {len(path) - 1}")
    else:
        print("Бұл екі тақырыптың арасында бағытталған жол табылмады.")

    print("\n3) ЦИКЛДІ АНЫҚТАУДЫ ТЕКСЕРУ")
    incorrect_graph = deepcopy(graph)
    incorrect_graph["Функцияны зерттеу"].append("Алгебра негіздері")
    try:
        topological_sort_dfs(incorrect_graph)
        print("Қате: цикл анықталмады.")
    except CycleError as error:
        print(f"Дұрыс емес тәуелділік анықталды. {error}")

    print("\nАЛГОРИТМДЕРДІҢ ҚЫСҚАША САЛЫСТЫРЫЛУЫ")
    print("BFS: O(V + E) уақыт, O(V) жад; ең аз қабырға саны бар жолды табады.")
    print("DFS: O(V + E) уақыт, O(V) жад; толық оқу ретін құрады және циклді табады.")
    print("Негізгі таңдау: толық оқу ретін алу үшін DFS топологиялық сұрыптауы.")
    print("=" * 68)


if __name__ == "__main__":
    run_demo()
