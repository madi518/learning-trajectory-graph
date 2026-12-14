import unittest

from main import (
    COURSE_GRAPH,
    CycleError,
    bfs_shortest_path,
    count_edges,
    topological_sort_dfs,
)


class LearningTrajectoryTests(unittest.TestCase):
    def test_graph_has_at_least_ten_topics(self):
        self.assertGreaterEqual(len(COURSE_GRAPH), 10)

    def test_edge_count_is_correct(self):
        self.assertEqual(count_edges(COURSE_GRAPH), 14)

    def test_topological_order_respects_every_prerequisite(self):
        order = topological_sort_dfs(COURSE_GRAPH)
        position = {topic: index for index, topic in enumerate(order)}
        for topic, next_topics in COURSE_GRAPH.items():
            for next_topic in next_topics:
                self.assertLess(position[topic], position[next_topic])

    def test_bfs_finds_a_shortest_path(self):
        path = bfs_shortest_path(
            COURSE_GRAPH, "Алгебра негіздері", "Функцияны зерттеу"
        )
        self.assertIsNotNone(path)
        self.assertEqual(path[0], "Алгебра негіздері")
        self.assertEqual(path[-1], "Функцияны зерттеу")
        self.assertEqual(len(path) - 1, 5)

    def test_bfs_returns_none_when_no_path_exists(self):
        self.assertIsNone(
            bfs_shortest_path(
                COURSE_GRAPH, "Геометрия негіздері", "Функцияны зерттеу"
            )
        )

    def test_dfs_detects_a_cycle(self):
        graph_with_cycle = {topic: list(neighbors) for topic, neighbors in COURSE_GRAPH.items()}
        graph_with_cycle["Функцияны зерттеу"].append("Алгебра негіздері")
        with self.assertRaises(CycleError):
            topological_sort_dfs(graph_with_cycle)

    def test_unknown_vertex_is_reported(self):
        with self.assertRaises(ValueError):
            bfs_shortest_path(COURSE_GRAPH, "Белгісіз тақырып", "Туынды")


if __name__ == "__main__":
    unittest.main()
