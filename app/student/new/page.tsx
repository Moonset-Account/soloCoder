'use client';

import { useState, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/components/providers/AuthProvider';
import { MapPin, Upload, X, Camera, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Building {
  id: string;
  name: string;
  code: string;
  campus: string;
  floors: number;
}

interface Location {
  id: string;
  name: string;
  floor: number;
  roomNumber: string | null;
  xCoordinate: number | null;
  yCoordinate: number | null;
}

interface PhotoAnnotation {
  x: number;
  y: number;
  note: string;
}

interface PhotoWithAnnotation {
  file: File;
  preview: string;
  annotations: PhotoAnnotation[];
}

export default class NewRepairPage extends React.Component {
  static useAuth = useAuth;
  
  render() {
    return <NewRepairPageContent />;
  }
}

function NewRepairPageContent() {
  const { token } = useAuth();
  const router = useRouter();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [contactPhone, setContactPhone] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [photos, setPhotos] = useState<PhotoWithAnnotation[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFloorPlan, setShowFloorPlan] = useState(false);
  const [planPosition, setPlanPosition] = useState({ x: 50, y: 50 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const planRef = useRef<HTMLDivElement>(null);

  const categories = [
    { value: 'ELECTRICAL', label: '水电维修' },
    { value: 'PLUMBING', label: '管道疏通' },
    { value: 'APPLIANCE', label: '电器设备' },
    { value: 'FURNITURE', label: '家具维修' },
    { value: 'STRUCTURE', label: '建筑维修' },
    { value: 'OTHER', label: '其他' },
  ];

  const priorities = [
    { value: 'LOW', label: '低' },
    { value: 'MEDIUM', label: '中' },
    { value: 'HIGH', label: '高' },
    { value: 'CRITICAL', label: '紧急' },
  ];

  useEffect(() => {
    fetchBuildings();
  }, []);

  useEffect(() => {
    if (selectedBuilding) {
      fetchLocations(selectedBuilding);
    }
  }, [selectedBuilding]);

  const fetchBuildings = async () => {
    try {
      const response = await fetch('/api/buildings');
      if (response.ok) {
        const data = await response.json();
        setBuildings(data);
      }
    } catch (error) {
      console.error('Failed to fetch buildings:', error);
    }
  };

  const fetchLocations = async (buildingId: string) => {
    try {
      const response = await fetch(`/api/buildings/${buildingId}/locations`);
      if (response.ok) {
        const data = await response.json();
        setLocations(data);
      }
    } catch (error) {
      console.error('Failed to fetch locations:', error);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPhotos((prev) => [
          ...prev,
          {
            file,
            preview: event.target?.result as string,
            annotations: [],
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePlanClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!planRef.current) return;
    const rect = planRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPlanPosition({ x, y });
  };

  const selectLocationOnMap = (location: Location) => {
    setSelectedLocation(location.id);
    if (location.xCoordinate && location.yCoordinate) {
      setPlanPosition({ x: location.xCoordinate, y: location.yCoordinate });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('buildingId', selectedBuilding);
      formData.append('locationId', selectedLocation || '');
      formData.append('locationNote', locationNote);
      formData.append('contactPhone', contactPhone);
      formData.append('pointX', planPosition.x.toString());
      formData.append('pointY', planPosition.y.toString());

      photos.forEach((photo, index) => {
        formData.append('photos', photo.file);
        formData.append(`annotations_${index}`, JSON.stringify(photo.annotations));
      });

      const response = await fetch('/api/work-orders', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/orders/${data.id}`);
      } else {
        const error = await response.json();
        alert(error.error || '提交失败，请重试');
      }
    } catch (error) {
      console.error('Submit error:', error);
      alert('提交失败，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedBuildingData = buildings.find((b) => b.id === selectedBuilding);
  const floorLocations = locations.filter((l) => l.floor === selectedFloor);

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">我要报修</h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">基本信息</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    报修标题 *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input-field"
                    placeholder="简要描述问题"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    报修类别 *
                  </label>
                  <select
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input-field"
                  >
                    <option value="">请选择类别</option>
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    紧急程度
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="input-field"
                  >
                    {priorities.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    联系电话
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="input-field"
                    placeholder="方便联系您的电话"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  详细描述 *
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field resize-none"
                  placeholder="请详细描述问题情况..."
                />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">位置信息</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    楼栋 *
                  </label>
                  <select
                    required
                    value={selectedBuilding}
                    onChange={(e) => setSelectedBuilding(e.target.value)}
                    className="input-field"
                  >
                    <option value="">请选择楼栋</option>
                    {buildings.map((building) => (
                      <option key={building.id} value={building.id}>
                        {building.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedBuildingData && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      楼层
                    </label>
                    <select
                      value={selectedFloor}
                      onChange={(e) => setSelectedFloor(Number(e.target.value))}
                      className="input-field"
                    >
                      {Array.from({ length: selectedBuildingData.floors }, (_, i) => i + 1).map(
                        (floor) => (
                          <option key={floor} value={floor}>
                            {floor}楼
                          </option>
                        )
                      )}
                    </select>
                  </div>
                )}
              </div>

              {selectedBuilding && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setShowFloorPlan(!showFloorPlan)}
                    className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center"
                  >
                    <MapPin className="h-4 w-4 mr-1" />
                    {showFloorPlan ? '隐藏平面图' : '在平面图上标注位置'}
                  </button>

                  {showFloorPlan && (
                    <div className="mt-4 bg-gray-100 rounded-lg p-4">
                      <div
                        ref={planRef}
                        onClick={handlePlanClick}
                        className="relative bg-white border-2 border-dashed border-gray-300 rounded-lg h-64 cursor-crosshair overflow-hidden"
                        style={{
                          backgroundImage: `
                            linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)
                          `,
                          backgroundSize: '20px 20px',
                        }}
                      >
                        <div className="absolute inset-0 p-4">
                          <div className="grid grid-cols-4 gap-2 h-full">
                            {floorLocations.map((location) => (
                              <button
                                key={location.id}
                                type="button"
                                onClick={() => selectLocationOnMap(location)}
                                className={`flex items-center justify-center text-xs p-2 rounded-lg transition-colors ${
                                  selectedLocation === location.id
                                    ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                }`}
                              >
                                {location.roomNumber || location.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div
                          className="absolute w-6 h-6 -ml-3 -mt-3 pointer-events-none"
                          style={{ left: `${planPosition.x}%`, top: `${planPosition.y}%` }}
                        >
                          <div className="w-6 h-6 bg-red-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2 text-center">
                        点击平面图选择或标注具体位置
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  位置补充说明
                </label>
                <input
                  type="text"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  className="input-field"
                  placeholder="如：302室进门左手边卫生间"
                />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">照片凭证</h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {photos.map((photo, index) => (
                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden">
                    <img
                      src={photo.preview}
                      alt={`照片 ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 hover:border-primary-500 hover:text-primary-500 transition-colors"
                >
                  <Camera className="h-8 w-8 mb-2" />
                  <span className="text-sm">添加照片</span>
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />

              <p className="text-xs text-gray-500 mt-2">
                最多可上传5张照片，支持jpg、png格式
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 btn-secondary py-3"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    提交中...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5 mr-2" />
                    提交报修
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
