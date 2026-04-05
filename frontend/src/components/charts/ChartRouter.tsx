import BarChartViz from "./BarChartViz";
import PieChartViz from "./PieChartViz";
import GroupedBarViz from "./GroupedBarViz";
import type { VizPayload } from "../../types/budget";

export default function ChartRouter({ viz }: { viz: VizPayload }) {
  switch (viz.viz_type) {
    case "bar":
      return <BarChartViz viz={viz} />;
    case "pie":
      return <PieChartViz viz={viz} />;
    case "grouped_bar":
      return <GroupedBarViz viz={viz} />;
    default:
      return null;
  }
}
