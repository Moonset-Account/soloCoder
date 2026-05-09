import { useState, useEffect } from 'react';
import type { Course } from '../types';
import CourseTypeBadge from './CourseTypeBadge';

interface CourseListProps {
  date: string;
  onSelectCourse: (course: Course) => void;
  selectedCourseId?: number;
}

export default function CourseList({ date, onSelectCourse, selectedCourseId }: CourseListProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/courses?date=${date}`);
        const result = await response.json();
        if (response.ok) {
          setCourses(result.data || []);
        } else {
          setError(result.error || '获取课程列表失败');
        }
      } catch (err) {
        setError('网络请求失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    };

    if (date) {
      fetchCourses();
    }
  }, [date]);

  if (loading) {
    return (
      <div className="card">
        <div className="card-body">
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner"></div>
            <p style={{ marginTop: '0.5rem', color: 'var(--gray-500)' }}>加载课程中...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="alert alert-error">{error}</div>
        </div>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="icon">📅</div>
            <h3>暂无课程安排</h3>
            <p>当天没有安排任何课程</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
      {courses.map((course) => {
        const isFull = course.enrolledCount >= course.capacity;
        const progressPercent = (course.enrolledCount / course.capacity) * 100;
        
        return (
          <div
            key={course.id}
            className={`course-card ${selectedCourseId === course.id ? 'selected' : ''}`}
            onClick={() => onSelectCourse(course)}
            style={{ cursor: 'pointer' }}
          >
            <div className="course-card-header">
              <h3>{course.name}</h3>
              <div className="meta">
                <CourseTypeBadge type={course.courseType} />
                <span>⏰ {course.startTime}</span>
              </div>
            </div>
            <div className="course-card-body">
              <div style={{ marginBottom: '0.5rem' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  fontSize: '0.75rem',
                  marginBottom: '0.25rem'
                }}>
                  <span style={{ color: 'var(--gray-600)' }}>👨‍🏫 {course.instructor}</span>
                  <span style={{ color: isFull ? 'var(--danger-color)' : 'var(--gray-600)' }}>
                    {course.enrolledCount}/{course.capacity}
                  </span>
                </div>
                <div className={`progress-bar ${isFull ? 'danger' : progressPercent > 80 ? 'warning' : ''}`}>
                  <div className="progress" style={{ width: `${progressPercent}%` }}></div>
                </div>
              </div>
            </div>
            <div className="course-card-footer">
              {isFull ? (
                <span className="badge badge-danger">已满</span>
              ) : (
                <span className="badge badge-success">可报名</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
