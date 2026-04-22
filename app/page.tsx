"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { LayoutDashboard, Key, Activity, Terminal, CreditCard, LogOut, Play } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";


export default function Home() {
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeView, setActiveView] = useState("overview");

  // Playground State
  const [testBio, setTestBio] = useState("Just looking for love. Add my whatsapp +123456789");
  const [testMessages, setTestMessages] = useState("Hey beautiful\nDo you invest in crypto?");
  const [testResponse, setTestResponse] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Live Logs State
  const [liveLogs, setLiveLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  const chartData = useMemo(() => {
    const dataMap: Record<string, { name: string; calls: number; blocked: number }> = {};

    // 1. Set up the last 7 days on the X-axis
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }); // "Mon", "Tue", etc.
      dataMap[dayName] = { name: dayName, calls: 0, blocked: 0 };
    }

    // 2. Loop through the live database logs and count them
    liveLogs.forEach(log => {
      // Ensure we are parsing the timestamp correctly
      const logDate = new Date(log.timestamp);
      const dayName = logDate.toLocaleDateString('en-US', { weekday: 'short' });

      if (dataMap[dayName]) {
        dataMap[dayName].calls += 1;
        if (log.action === "block") {
          dataMap[dayName].blocked += 1;
        }
      }
    });

    return Object.values(dataMap);
  }, [liveLogs]);

  const generateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`http://127.0.0.1:8000/clients/register?company=${company}&email=${email}`, {
        method: "POST",
      });
      const data = await response.json();
      setApiKey(data.your_api_key);
    } catch (error) {
      console.error("Failed to generate key", error);
    } finally {
      setLoading(false);
    }
  };

  const runPlaygroundTest = async () => {
    if (!apiKey) return;
    setIsTesting(true);
    setTestResponse(null);

    const messageArray = testMessages.split("\n").filter((msg) => msg.trim() !== "");

    try {
      const response = await fetch("http://127.0.0.1:8000/verify/text", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          user_bio: testBio,
          messages: messageArray,
        }),
      });
      const data = await response.json();
      setTestResponse(data);

      // Refresh the logs immediately after a test run!
      fetchLiveLogs();
    } catch (error) {
      setTestResponse({ error: "Failed to connect to Python backend." });
    } finally {
      setIsTesting(false);
    }
  };

  const fetchLiveLogs = async () => {
    if (!apiKey) return;
    setIsLoadingLogs(true);
    try {
      const response = await fetch("http://127.0.0.1:8000/logs", {
        headers: { "x-api-key": apiKey }
      });
      const data = await response.json();

      // THE FIX: Check if the backend actually sent an array!
      if (Array.isArray(data)) {
        setLiveLogs(data);
      } else {
        console.error("Backend returned an error instead of an array:", data);
        setLiveLogs([]); // Fallback to an empty array so the page doesn't crash
      }

    } catch (error) {
      console.error("Failed to fetch logs", error);
      setLiveLogs([]);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  // Watch for view changes to fetch fresh data
  useEffect(() => {
    if (activeView === "logs" || activeView === "overview") {
      fetchLiveLogs();
    }
  }, [activeView, apiKey]);

  const handleLogout = () => {
    setApiKey(null);
    setCompany("");
  };

  if (!apiKey) {
    return (
        <main className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-foreground font-sans">
          <Card className="w-full max-w-md shadow-2xl border-border">
            <CardHeader>
              <CardTitle className="text-3xl tracking-tight">Dice API</CardTitle>
              <CardDescription className="text-muted-foreground text-base">
                Stop rolling the dice on bad actors. Provision your security key.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={generateKey} className="flex flex-col gap-5">
                <Input type="text" placeholder="Company Name" required value={company} onChange={(e) => setCompany(e.target.value)} className="bg-muted/50" />
                <Input type="email" placeholder="Developer Email" required value={email} onChange={(e) => setEmail(e.target.value)} className="bg-muted/50" />
                <Button type="submit" disabled={loading} className="w-full mt-2">
                  {loading ? "Provisioning..." : "Generate API Key"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </main>
    );
  }

  return (
      <div className="min-h-screen bg-background flex text-foreground font-sans">
        <aside className="w-64 border-r border-border bg-muted/20 flex flex-col">
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-bold tracking-tight">Dice API</h2>
            <p className="text-xs text-muted-foreground mt-1">Workspace: {company}</p>
          </div>
          <nav className="flex-1 p-4 space-y-2">
            <button onClick={() => setActiveView("overview")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium ${activeView === "overview" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground hover:text-foreground"}`}><LayoutDashboard size={18} /> Overview</button>
            <button onClick={() => setActiveView("logs")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium ${activeView === "logs" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground hover:text-foreground"}`}><Activity size={18} /> Request Logs</button>
            <button onClick={() => setActiveView("playground")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium ${activeView === "playground" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground hover:text-foreground"}`}><Terminal size={18} /> API Playground</button>
            <button onClick={() => setActiveView("keys")} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium ${activeView === "keys" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground hover:text-foreground"}`}><Key size={18} /> API Keys</button>
          </nav>
          <div className="p-4 border-t border-border space-y-2">
            <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-red-950/30 text-red-500 hover:text-red-400 transition-colors text-sm font-medium"><LogOut size={18} /> Sign Out</button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto p-8">

            {activeView === "overview" && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <h1 className="text-3xl font-bold tracking-tight">Overview</h1>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <Card className="border-border"><CardHeader className="pb-2"><CardDescription>Active Key Status</CardDescription><CardTitle className="text-sm font-mono text-green-500 mt-2">Active</CardTitle></CardHeader></Card>
                    <Card className="border-border"><CardHeader className="pb-2"><CardDescription>Total API Scans</CardDescription><CardTitle className="text-3xl">{liveLogs.length}</CardTitle></CardHeader></Card>
                    <Card className="border-border border-red-900/30 bg-red-950/10"><CardHeader className="pb-2"><CardDescription className="text-red-400">Bots Blocked</CardDescription><CardTitle className="text-3xl text-red-500">{liveLogs.filter(log => log.action === 'block').length}</CardTitle></CardHeader></Card>
                  </div>

                  {/* Chart is still using mock data for now */}
                  <Card className="border-border p-6">
                    <h3 className="text-lg font-semibold mb-6">Threat Mitigation (Last 7 Days)</h3>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                          <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                          <Line type="monotone" dataKey="calls" stroke="#3b82f6" strokeWidth={2} dot={false} name="Total Scans" />
                          <Line type="monotone" dataKey="blocked" stroke="#ef4444" strokeWidth={2} dot={false} name="Blocked" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
            )}

            {activeView === "logs" && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <h1 className="text-3xl font-bold tracking-tight">Request Logs</h1>
                  <Card className="border-border overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted/30">
                        <TableRow className="border-border hover:bg-transparent">
                          <TableHead>Request ID</TableHead><TableHead>Endpoint</TableHead><TableHead className="text-right">Risk Score</TableHead><TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {liveLogs.map((log) => (
                            <TableRow key={log.id} className="border-border border-b hover:bg-muted/20">
                              <TableCell className="font-mono text-xs text-muted-foreground">{log.id}</TableCell>
                              <TableCell className="font-mono text-xs">{log.endpoint}</TableCell>
                              <TableCell className="text-right font-mono font-medium">{log.risk_score}/100</TableCell>
                              <TableCell className="text-right">
                                {log.action === "block" && <Badge variant="outline" className="bg-red-950/30 text-red-500 border-red-900/50">BLOCKED</Badge>}
                                {log.action === "pass" && <Badge variant="outline" className="bg-green-950/30 text-green-500 border-green-900/50">PASSED</Badge>}
                                {log.action === "flag" && <Badge variant="outline" className="bg-yellow-950/30 text-yellow-500 border-yellow-900/50">FLAGGED</Badge>}
                              </TableCell>
                            </TableRow>
                        ))}
                        {liveLogs.length === 0 && !isLoadingLogs && (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No API traffic recorded yet.</TableCell>
                            </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Card>
                </div>
            )}

            {activeView === "playground" && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <h1 className="text-3xl font-bold tracking-tight">API Playground</h1>
                  <p className="text-muted-foreground mb-8">Test your bot detection logic with live traffic simulation.</p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card className="border-border shadow-md">
                      <CardHeader className="bg-muted/30 border-b border-border">
                        <CardTitle className="text-lg">Request Payload</CardTitle>
                        <CardDescription>Simulate incoming dating app data.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6 pt-6">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">User Bio</label>
                          <Textarea
                              value={testBio}
                              onChange={(e) => setTestBio(e.target.value)}
                              className="bg-muted/50 font-mono text-sm h-24"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">Recent Messages (One per line)</label>
                          <Textarea
                              value={testMessages}
                              onChange={(e) => setTestMessages(e.target.value)}
                              className="bg-muted/50 font-mono text-sm h-32"
                          />
                        </div>
                        <Button onClick={runPlaygroundTest} disabled={isTesting} className="w-full gap-2">
                          <Play size={16} /> {isTesting ? "Scanning..." : "Run Security Scan"}
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-border shadow-md bg-neutral-950">
                      <CardHeader className="border-b border-border">
                        <CardTitle className="text-lg flex justify-between items-center">
                          JSON Response
                          {testResponse?.analysis?.action === "block" && <Badge variant="outline" className="bg-red-950/30 text-red-500 border-red-900/50">THREAT BLOCKED</Badge>}
                          {testResponse?.analysis?.action === "pass" && <Badge variant="outline" className="bg-green-950/30 text-green-500 border-green-900/50">THREAT PASSED</Badge>}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6 h-[400px] overflow-auto">
                        {testResponse ? (
                            <pre className="text-sm font-mono text-green-400 break-all whitespace-pre-wrap">
                        {JSON.stringify(testResponse, null, 2)}
                      </pre>
                        ) : (
                            <div className="h-full flex items-center justify-center text-muted-foreground text-sm font-mono">
                              // Waiting for request...
                            </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
            )}

            {activeView === "keys" && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <h1 className="text-3xl font-bold tracking-tight">API Keys</h1>
                  <div className="bg-muted/50 border border-border p-6 rounded-lg max-w-xl">
                    <code className="block bg-background border border-border p-3 rounded-md text-sm text-foreground break-all shadow-inner font-mono">{apiKey}</code>
                  </div>
                </div>
            )}

          </div>
        </main>
      </div>
  );
}