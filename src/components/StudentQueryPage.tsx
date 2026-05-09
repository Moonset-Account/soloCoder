import { useState, useEffect } from 'react';
import type { Student } from '../types';
import StatusBadge from './StatusBadge';

interface StudentAttendance {
  id: number;
  courseId: number;
  status: string;
  signedInAt?: string;
  notes?: string;
  createdAt: string;
  courseName: string;
  instructor: string;
  startTime: string;
  date: string;
}

export default function StudentQueryPage() {
  const [phone, setPhone] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [attendances, setAttendances] = useState<StudentAttendance[]>([]);

  const handleSearch = async () => {
    if (!phone.trim()) {
      setError('请输入手机号');
      return;
    }

    setSearching(true);
    setError(null);
    setStudent(null);
    setAttendances([]);

    try {
      const studentResponse = await fetch(`/api/students?q=${encodeURIComponent(phone)}`);
      const studentResult = await studentResponse.json();

      if (!studentResponse.ok) {
        setError(studentResult.error || '搜索失败');
        return;
      }

      const students: Student[] = studentResult.data || [];
      
      if (students.length === 0) {
        setError('未找到该手机号对应的学员');
        return;
      }

      const matchedStudent = students.find(s => s.phone === phone.trim()) || students[0];
      setStudent(matchedStudent);

      const attendanceResponse = await fetch(`/api/attendances?studentId=${matchedStudent.id}`);
      const attendanceResult = await attendanceResponse.json();

      if (attendanceResponse.ok) {
        setAttendances(attendanceResult.data || []);
      }
    } catch (err) {
      setError('网络请求失败，请稍后重试');
    } finally {
      setSearching(false);
    }
  };

  const remainingClasses = student ? student.totalClasses - student.usedClasses : 0;

  return (
    <div>
      <div className="page-header">
        <h1>剩余课时查询</h1>
        <p>学员可以通过手机号查询自己的课程记录和剩余课时</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2>查询学员信息</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <input
                type="tel"
                className="form-control"
                placeholder="请输入报名时使用的手机号"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch();
                  }
                }}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={handleSearch}
              disabled={searching}
            >
              {searching ? '查询中...' : '查询'}
            </button>
          </div>
          {error && (
            <div className="alert alert-error" style={{ marginTop: '1rem' }}>
              {error}
            </div>
          )}
        </div>
      </div>

      {student && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h2>学员信息</h2>
          </div>
          <div className="card-body">
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '1rem' 
            }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                  姓名
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{student.name}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                  手机号
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{student.phone}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                  总课时
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{student.totalClasses} 节</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                  已使用
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--warning-color)' }}>{student.usedClasses} 节</div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                  剩余课时
                </div>
                <div style={{ 
                  fontSize: '2rem', 
                  fontWeight: 700, 
                  color: remainingClasses > 5 ? 'var(--success-color)' : remainingClasses > 0 ? 'var(--warning-color)' : 'var(--danger-color)'
                }}>
                  {remainingClasses} 节
                </div>
                <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
                  <div 
                    className={`progress ${remainingClasses <= 0 ? 'danger' : remainingClasses <= 5 ? 'warning' : 'success'}`}
                    style={{ width: `${remainingClasses > 0 ? (remainingClasses / student.totalClasses) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {attendances.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2>课程记录</h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <div style={{ display: 'table', width: '100%' }}>
              <div style={{ display: 'table-row', background: 'var(--gray-50)' }}>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>日期</div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>时间</div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>课程</div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>老师</div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>状态</div>
              </div>
              {attendances.map((attendance) => (
                <div key={attendance.id} style={{ display: 'table-row' }}>
                  <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)' }}>
                    {attendance.date}
                  </div>
                  <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)' }}>
                    {attendance.startTime}
                  </div>
                  <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)', fontWeight: 500 }}>
                    {attendance.courseName}
                  </div>
                  <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)', color: 'var(--gray-600)' }}>
                    {attendance.instructor}
                  </div>
                  <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)' }}>
                    <StatusBadge status={attendance.status as any} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!student && !searching && (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="icon">🔍</div>
              <h3>输入手机号查询</h3>
              <p>请输入报名时使用的手机号来查询您的课程记录</p>
              <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                <p>示例手机号：</p>
                <p>13800138001（张明）</p>
                <p>13800138002（李华）</p>
                <p>13800138003（王芳）</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
