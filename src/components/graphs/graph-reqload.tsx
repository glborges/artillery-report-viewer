import React, { useContext, Fragment }  from "react";
import { ReportContext } from "../../contexts/report-context";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const GraphReqLoad = () => {
  const context = useContext(ReportContext);
  const { intermediate } = context.report.results;
  const colors = {
    count: "rgba(229, 235, 54, 0.5)",
    mean: "rgba(235, 145, 54, 0.5)"
  };

  const mapChartData = () => {
    const datasets = [];
    const labels = [];
    const rps_count = [];
    const rps_mean = [];
    intermediate.forEach((item) => {
      let d = new Date(item.timestamp.toString());
      labels.push(d.toLocaleString());
      rps_count.push(item.rps.count);
      rps_mean.push(item.rps.mean);
    });
    datasets.push({
      label: "Requests",
      data: rps_count,
      fill: false,
      borderColor: colors.count,
      yAxisID: "y"
    });
    datasets.push({
      label: "(avg) Requests per second",
      data: rps_mean,
      fill: false,
      borderColor: colors.mean,
      yAxisID: "y"
    });
    return {
      labels: labels,
      datasets: datasets
    };
  };

  return (
    <Fragment>
      <a id="graph_reqload"></a>
      <div className="card mb-4">
        <div className="card-header card-header-success mb-3">
          <i className="fas fa-chart-area"></i> Requests over time
        </div>
        { intermediate.length === 0 
        ? <div className="list-group-item text-muted">No Results</div>
        : <div className="card-body">
          <Line data={mapChartData()} options={options} />
          </div>
        }
      </div>
    </Fragment>
  );
};

const options = {
  scales: {
    y: {
      type: "linear" as const,
      display: true,
      beginAtZero: true
    }
  }
};

export default GraphReqLoad;
