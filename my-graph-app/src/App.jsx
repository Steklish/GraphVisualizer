import React, { useState, useEffect, useCallback } from 'react';
import NetworkGraph from './NetworkGraph.jsx';
import SearchSection from './SearchSection.jsx';
import Sidebar from './Sidebar.jsx';
import './index.css';

function App() {
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] });
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchResults, setSearchResults] = useState(null);
  const [activeTab, setActiveTab] = useState('graph'); // 'graph' or 'table'
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    // Fetch graph data from the backend API using a default query
    const fetchGraphData = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/query', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: "MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 100"
          }),
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        setGraphData(data.graph); // Changed from data to data.graph

        // Log nodes and edges count after loading
        console.log(`Loaded graph data: ${data.graph.nodes.length} nodes, ${data.graph.edges.length} edges`);

        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
        console.error('Error fetching graph data:', err);
      }
    };

    fetchGraphData();
  }, []);

  const handleSearch = async (query) => {
    if (!query.trim()) return;

    setSearchLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: query }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setSearchResults(data);

      // Additionally update the graph visualization with the new data
      if (data.graph) {
        setGraphData(data.graph);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error searching:', err);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleNodeSelect = useCallback((nodeData) => {
    if (nodeData === null) {
      setSelectedItem(null);
    } else {
      setSelectedItem({ type: 'node', data: nodeData });
    }
  }, []);

  const handleEdgeSelect = useCallback((edgeData) => {
    if (edgeData) {
      setSelectedItem({ type: 'edge', data: edgeData });
    } else {
      setSelectedItem(null);
    }
  }, []);

  if (loading) {
    return <div className="app-loading">Loading graph data...</div>;
  }

  if (error && !searchLoading) {
    return (
      <div className="app-error">
        <h2>Error loading graph data</h2>
        <p>{error}</p>
        <p>Make sure the backend server is running on http://localhost:8000</p>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="app-container">
        <SearchSection
          onSearch={handleSearch}
        />

        <div className="main-content">
          <div className="visualization-container">
            {/* Tab switch in top corner of canvas */}
            <div className="tab-switch-container">
              <div className={`tab-switch ${activeTab === 'graph' ? 'active' : ''}`} onClick={() => setActiveTab('graph')}>
                Graph
              </div>
              <div className={`tab-switch ${activeTab === 'table' ? 'active' : ''}`} onClick={() => setActiveTab('table')}>
                Table
              </div>
            </div>

            {searchLoading ? (
              <div className="search-loading">Searching...</div>
            ) : (
              <>
                {activeTab === 'graph' ? (
                  <NetworkGraph
                    data={graphData}
                    onNodeSelect={handleNodeSelect}
                    onEdgeSelect={handleEdgeSelect}
                  />
                ) : (
                  <div className="table-visualization">
                    <h3>Search Results</h3>
                    {searchResults ? (
                      <div className="results-container">
                        {searchResults.graph && searchResults.graph.nodes && searchResults.graph.nodes.length > 0 && (
                          <div className="results-section">
                            <h4>Nodes</h4>
                            <table className="results-table">
                              <thead>
                                <tr>
                                  <th>ID</th>
                                  <th>Name</th>
                                  <th>Label</th>
                                </tr>
                              </thead>
                              <tbody>
                                {searchResults.graph.nodes.map((node) => (
                                  <tr
                                    key={node.id ? node.id : node.key}
                                    onClick={() => setSelectedItem({ type: 'node', data: node })}
                                    className="table-row-clickable"
                                  >
                                    <td>{node.id ? node.id : node.key}</td>
                                    <td>{node.properties ? node.properties.name : (node.attributes ? node.attributes.name : 'N/A')}</td>
                                    <td>{node.labels ? node.labels.join(', ') : (node.attributes ? node.attributes.label : 'N/A')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        {searchResults.graph && searchResults.graph.edges && searchResults.graph.edges.length > 0 && (
                          <div className="results-section">
                            <h4>Edges</h4>
                            <table className="results-table">
                              <thead>
                                <tr>
                                  <th>ID</th>
                                  <th>Source</th>
                                  <th>Target</th>
                                  <th>Type</th>
                                </tr>
                              </thead>
                              <tbody>
                                {searchResults.graph.edges.map((edge) => (
                                  <tr
                                    key={edge.id ? edge.id : edge.key}
                                    onClick={() => setSelectedItem({ type: 'edge', data: edge })}
                                    className="table-row-clickable"
                                  >
                                    <td>{edge.id ? edge.id : edge.key}</td>
                                    <td>{edge.source}</td>
                                    <td>{edge.target}</td>
                                    <td>{edge.type ? edge.type : (edge.attributes ? edge.attributes.label : 'N/A')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        {searchResults.table && searchResults.table.length > 0 && (
                          <div className="results-section">
                            <h4>Raw Data</h4>
                            <table className="results-table">
                              <thead>
                                <tr>
                                  {/* Generate headers from the keys in the first row */}
                                  {searchResults.table[0] && Object.keys(searchResults.table[0]).map((key) => (
                                    <th key={key}>{key}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {searchResults.table.map((row, index) => (
                                  <tr
                                    key={index}
                                    className="table-row-clickable"
                                  >
                                    {row && Object.values(row).map((value, idx) => (
                                      <td key={idx}>{typeof value === 'object' ? JSON.stringify(value) : value}</td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        {!searchResults.graph && !searchResults.table && (
                          <p>No results found</p>
                        )}
                      </div>
                    ) : (
                      <p>Run a search to see results</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <Sidebar selectedItem={selectedItem} />
        </div>
      </div>
    </div>
  );
}

export default App;