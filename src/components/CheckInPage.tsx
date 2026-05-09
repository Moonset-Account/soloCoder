import { useState } from 'react';
import type { Course } from '../types';
import CourseList from './CourseList';
import AttendanceList from './AttendanceList';
import StudentEnrollModal from './StudentEnrollModal';

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export default function CheckInPage() {
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div>
      <div className="page-header" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1>报名签到与流程处理</h1>
          <p>管理课程报名、签到核验和状态追踪</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="date"
            className="form-control"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSelectedCourse(null);
            }}
            style={{ width: 'auto' }}
          />
          {selectedCourse && selectedCourse.enrolledCount < selectedCourse.capacity && (
            <button
              className="btn btn-primary"
              onClick={() => setShowEnrollModal(true)}
            >
              + 添加学员
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1rem', marginBottom: '1rem', color: 'var(--gray-700)' }}>
            📚 当日课程列表
          </h2>
          <CourseList
            key={`${selectedDate}-${refreshKey}`}
            date={selectedDate}
            onSelectCourse={setSelectedCourse}
            selectedCourseId={selectedCourse?.id}
          />
        </div>

        {selectedCourse && (
          <div style={{ marginTop: '1.5rem' }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              marginBottom: '1rem',
              gap: '0.5rem'
            }}>
              <h2 style={{ fontSize: '1rem', color: 'var(--gray-700)', margin: 0 }}>
                👥 {selectedCourse.name} - 签到记录
              </h2>
            </div>
            <AttendanceList
              key={selectedCourse.id}
              courseId={selectedCourse.id}
              onRefresh={handleRefresh}
            />
          </div>
        )}
      </div>

      <StudentEnrollModal
        isOpen={showEnrollModal}
        onClose={() => setShowEnrollModal(false)}
        course={selectedCourse}
        onSuccess={handleRefresh}
      />

      <div className="mobile-actions">
        {selectedCourse && selectedCourse.enrolledCount < selectedCourse.capacity && (
          <button 
            className="fab" 
            onClick={() => setShowEnrollModal(true)}
            title="添加学员"
          >
            +
          </button>
        )}
      </div>
    </div>
  );
}
