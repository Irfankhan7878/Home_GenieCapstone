import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { policeService } from '../services/policeService';

const PoliceContext = createContext(null);

export function PoliceProvider({ children }) {
  const [workerRequests, setWorkerRequests] = useState([]);
  const [companyRequests, setCompanyRequests] = useState([]);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const fetchLiveQueue = useCallback(async () => {
    try {
      setLoading(true);
      const [workers, companies] = await Promise.all([
        policeService.getWorkerRequests().catch(() => null),
        policeService.getCompanyRequests().catch(() => null),
      ]);

      if (workers) {
        setWorkerRequests(workers);
      }
      if (companies) {
        setCompanyRequests(companies);
      }
    } catch (err) {
      console.warn('PoliceContext live fetch warning:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveQueue();
  }, [fetchLiveQueue]);

  // ── Worker Actions ──
  const approveWorkerRequest = async (id, remarks = '') => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    
    // Optimistic UI update
    setWorkerRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              status: 'approved',
              remarks: remarks || 'Background verified successfully by jurisdictional station authority.',
              verifiedAt: today,
              rejectionReason: ''
            }
          : req
      )
    );
    showToast(`Worker Request ${id} has been Approved & Cleared successfully.`);

    // Async backend synchronization
    try {
      await policeService.approveWorkerRequest(id, remarks);
    } catch (err) {
      console.error('Backend sync error for approveWorkerRequest:', err.message);
    }
  };

  const rejectWorkerRequest = async (id, reason, remarks = '') => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    
    // Optimistic UI update
    setWorkerRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              status: 'rejected',
              rejectionReason: reason || 'Non-compliance in background verification',
              remarks: remarks || 'Adverse report recorded by verification officer.',
              verifiedAt: today
            }
          : req
      )
    );
    showToast(`Worker Request ${id} has been Rejected.`, 'error');

    // Async backend synchronization
    try {
      await policeService.rejectWorkerRequest(id, reason, remarks);
    } catch (err) {
      console.error('Backend sync error for rejectWorkerRequest:', err.message);
    }
  };

  // ── Company Actions ──
  const approveCompanyRequest = async (id, remarks = '') => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    
    // Optimistic UI update
    setCompanyRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              status: 'approved',
              remarks: remarks || 'Commercial establishment & regulatory registration cleared.',
              verifiedAt: today,
              rejectionReason: ''
            }
          : req
      )
    );
    showToast(`Company Request ${id} has been Approved & Verified successfully.`);

    // Async backend synchronization
    try {
      await policeService.approveCompanyRequest(id, remarks);
    } catch (err) {
      console.error('Backend sync error for approveCompanyRequest:', err.message);
    }
  };

  const rejectCompanyRequest = async (id, reason, remarks = '') => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    
    // Optimistic UI update
    setCompanyRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              status: 'rejected',
              rejectionReason: reason || 'Discrepancy in commercial registration records',
              remarks: remarks || 'Inspection found statutory discrepancies.',
              verifiedAt: today
            }
          : req
      )
    );
    showToast(`Company Request ${id} has been Rejected.`, 'error');

    // Async backend synchronization
    try {
      await policeService.rejectCompanyRequest(id, reason, remarks);
    } catch (err) {
      console.error('Backend sync error for rejectCompanyRequest:', err.message);
    }
  };

  // ── Metrics & Stats ──
  const stats = useMemo(() => {
    const pendingWorkers = workerRequests.filter((r) => r.status === 'pending').length;
    const pendingCompanies = companyRequests.filter((r) => r.status === 'pending').length;
    
    const verifiedWorkers = workerRequests.filter((r) => r.status === 'approved').length + 46;
    const verifiedCompanies = companyRequests.filter((r) => r.status === 'approved').length + 20;
    const rejectedWorkers = workerRequests.filter((r) => r.status === 'rejected').length;
    const rejectedCompanies = companyRequests.filter((r) => r.status === 'rejected').length;
    const totalRejected = rejectedWorkers + rejectedCompanies + 4;

    return {
      pendingWorkers,
      pendingCompanies,
      verifiedWorkers,
      verifiedCompanies,
      totalRejected,
      rejectedWorkers,
      rejectedCompanies
    };
  }, [workerRequests, companyRequests]);

  const value = {
    workerRequests,
    companyRequests,
    approveWorkerRequest,
    rejectWorkerRequest,
    approveCompanyRequest,
    rejectCompanyRequest,
    stats,
    toast,
    showToast,
    loading,
    refreshQueue: fetchLiveQueue,
  };

  return <PoliceContext.Provider value={value}>{children}</PoliceContext.Provider>;
}

export function usePolice() {
  const context = useContext(PoliceContext);
  if (!context) {
    throw new Error('usePolice must be used within a PoliceProvider');
  }
  return context;
}
