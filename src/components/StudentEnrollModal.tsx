import { useState, useEffect } from 'react';
import type { Student, Course } from '../types';
import Modal from './Modal';

interface StudentEnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onSuccess: () => void;
}

export default function StudentEnrollModal({ isOpen, onClose, course, onSuccess }: StudentEnrollModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setStudents([]);
      setSelectedStudent(null);
      setError(null);
      return;
    }

    const searchStudents = async () => {
      if (!searchQuery.trim()) {
        setStudents([]);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/students?q=${encodeURIComponent(searchQuery)}`);
        const result = await response.json();
        if (response.ok) {
          setStudents(result.data || []);
        } else {
          setError(result.error || '搜索失败');
        }
      } catch (err) {
        setError('网络请求失败');
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(searchStudents, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, isOpen]);

  const handleEnroll = async () => {
    if (!selectedStudent || !course) return;

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          courseId: course.id
        })
      });
      const result = await response.json();
      if (response.ok) {
        onSuccess();
        onClose();
      } else {
        setError(result.error || '报名失败');
      }
    } catch (err) {
      setError('网络请求失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="添加学员报名"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            取消
          </button>
          <button
            className="btn btn-primary"
            onClick={handleEnroll}
            disabled={!selectedStudent || submitting}
          >
            {submitting ? '提交中...' : '确认报名'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error">{error}</div>}
      
      {course && (
        <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
          <strong>课程：</strong>{course.name} ({course.startTime})
          <br />
          <strong>容量：</strong>{course.enrolledCount}/{course.capacity}
        </div>
      )}

      <div className="form-group">
        <label>搜索学员（姓名或电话）</label>
        <input
          type="text"
          className="form-control"
          placeholder="输入学员姓名或手机号搜索..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSelectedStudent(null);
          }}
        />
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '1rem' }}>
          <div className="spinner"></div>
        </div>
      )}

      {!loading && students.length > 0 && (
        <div style={{ 
          maxHeight: '300px', 
          overflowY: 'auto',
          border: '1px solid var(--gray-200)',
          borderRadius: 'var(--border-radius)'
        }}>
          {students.map((student) => (
            <div
              key={student.id}
              onClick={() => setSelectedStudent(student)}
              style={{
                padding: '0.75rem 1rem',
                borderBottom: '1px solid var(--gray-100)',
                cursor: 'pointer',
                backgroundColor: selectedStudent?.id === student.id ? 'rgba(99, 102, 241, 0.05)' : 'transparent',
                transition: 'background-color 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 500 }}>{student.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                    {student.phone}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>剩余课时</div>
                  <div style={{ fontWeight: 600, color: student.totalClasses - student.usedClasses > 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
                    {student.totalClasses - student.usedClasses} / {student.totalClasses}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && searchQuery && students.length === 0 && (
        <div className="empty-state">
          <div className="icon">🔍</div>
          <h3>未找到学员</h3>
          <p>请尝试其他搜索关键词</p>
        </div>
      )}

      {!loading && !searchQuery && (
        <div className="empty-state">
          <div className="icon">👆</div>
          <h3>输入关键词搜索</h3>
          <p>输入学员姓名或手机号进行搜索</p>
        </div>
      )}
    </Modal>
  );
}
