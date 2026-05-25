import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Inventory from "@/pages/Inventory";
import Service from "@/pages/Service";
import Companies from "@/pages/Companies";
import Users from "@/pages/Users";
import Logs from "@/pages/Logs";
import Settings from "@/pages/Settings";

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route
                path="envanter"
                element={
                  <ProtectedRoute permission="inventory:view">
                    <Inventory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="servis"
                element={
                  <ProtectedRoute permission="service:view">
                    <Service />
                  </ProtectedRoute>
                }
              />
              <Route path="sirketler" element={<Companies />} />
              <Route
                path="kullanicilar"
                element={
                  <ProtectedRoute>
                    <Users />
                  </ProtectedRoute>
                }
              />
              <Route
                path="loglar"
                element={
                  <ProtectedRoute permission="logs:view">
                    <Logs />
                  </ProtectedRoute>
                }
              />
              <Route path="ayarlar" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
      </AuthProvider>
    </div>
  );
}

export default App;
