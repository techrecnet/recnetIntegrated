import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { httpClient } from '@/services/http-client';
import { authService } from '@/services/auth.service';

interface Batch {
  id: string;
  name: string;
  code: string;
  mentor?: { firstName: string; lastName: string };
  courseCount?: number;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBatches();
  }, []);

  const loadBatches = async () => {
    try {
      const response = await httpClient.get<{ success: boolean; data: Batch[] }>('/batches', { params: { limit: 20 } });
      setBatches(response.data?.data || []);
    } catch (err: any) {
      setError('Failed to load batches');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">RecNet LMS</h1>
          <button
            onClick={handleLogout}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold mb-6">My Batches</h2>

        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Loading batches...</p>
          </div>
        ) : batches.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No batches assigned yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {batches.map((batch) => (
              <div key={batch.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                <h3 className="text-xl font-bold mb-2">{batch.name}</h3>
                <p className="text-sm text-gray-600 mb-2">Code: <span className="font-semibold">{batch.code}</span></p>
                {batch.mentor && (
                  <p className="text-sm text-gray-600 mb-4">
                    Mentor: {batch.mentor.firstName} {batch.mentor.lastName}
                  </p>
                )}

                <button
                  onClick={() => navigate(`/batch/${batch.id}`)}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  View Courses
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
