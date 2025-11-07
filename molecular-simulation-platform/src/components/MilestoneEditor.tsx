import { useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectApi } from '../lib/api';

interface MilestoneForm {
  id?: string;
  title: string;
  description: string;
  percentage: number;
  due_date: string;
  amount: number;
}

interface MilestoneEditorProps {
  projectId: string;
  budgetMin: number;
  budgetMax: number;
  existingMilestones: any[];
  onSave: () => void;
  onCancel: () => void;
}

export default function MilestoneEditor({
  projectId,
  budgetMin,
  budgetMax,
  existingMilestones,
  onSave,
  onCancel,
}: MilestoneEditorProps) {
  const [milestones, setMilestones] = useState<MilestoneForm[]>(
    existingMilestones.length > 0
      ? existingMilestones.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description || '',
          percentage: m.percentage,
          due_date: m.due_date ? m.due_date.split('T')[0] : '',
          amount: m.amount,
        }))
      : [
          {
            title: '阶段一',
            description: '',
            percentage: 100,
            due_date: '',
            amount: budgetMin,
          },
        ]
  );

  const addMilestone = () => {
    setMilestones([
      ...milestones,
      {
        title: `阶段${milestones.length + 1}`,
        description: '',
        percentage: 0,
        due_date: '',
        amount: 0,
      },
    ]);
  };

  const removeMilestone = (index: number) => {
    if (milestones.length <= 1) {
      toast.error('至少需要保留一个里程碑');
      return;
    }
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const updateMilestone = (index: number, field: keyof MilestoneForm, value: any) => {
    const updated = [...milestones];
    updated[index] = { ...updated[index], [field]: value };

    // 自动计算金额
    if (field === 'percentage') {
      const budgetRange = budgetMax - budgetMin;
      updated[index].amount = budgetMin + (budgetRange * value) / 100;
    }

    setMilestones(updated);
  };

  const totalPercentage = milestones.reduce((sum, m) => sum + m.percentage, 0);

  const handleSave = async () => {
    if (totalPercentage !== 100) {
      toast.error(`里程碑百分比总和必须为100%，当前为${totalPercentage}%`);
      return;
    }

    try {
      // 创建新的里程碑
      for (let i = 0; i < milestones.length; i++) {
        const m = milestones[i];
        await projectApi.createMilestone({
          project_id: projectId,
          title: m.title,
          description: m.description,
          order_index: i + 1,
          percentage: m.percentage,
          amount: m.amount,
          status: 'engineer_editing',
          due_date: m.due_date || null,
        });
      }

      toast.success('里程碑已保存');
      onSave();
    } catch (error: any) {
      console.error('保存里程碑失败:', error);
      toast.error('保存失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">编辑里程碑</h3>
        <button
          type="button"
          onClick={addMilestone}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>添加里程碑</span>
        </button>
      </div>

      <div className="text-sm text-gray-600 bg-blue-50 p-4 rounded-md">
        总百分比：
        <span className={totalPercentage === 100 ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
          {totalPercentage}%
        </span>{' '}
        / 100%
      </div>

      <div className="space-y-4">
        {milestones.map((milestone, index) => (
          <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-medium text-gray-900">里程碑 {index + 1}</h4>
              {milestones.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeMilestone(index)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">里程碑名称</label>
                <input
                  type="text"
                  value={milestone.title}
                  onChange={(e) => updateMilestone(index, 'title', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例如：需求分析阶段"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">预期完成日期</label>
                <input
                  type="date"
                  value={milestone.due_date}
                  onChange={(e) => updateMilestone(index, 'due_date', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
              <textarea
                value={milestone.description}
                onChange={(e) => updateMilestone(index, 'description', e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="详细说明此阶段的工作内容..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">付款比例 (%)</label>
              <input
                type="number"
                value={milestone.percentage}
                onChange={(e) => updateMilestone(index, 'percentage', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                max="100"
                step="5"
              />
              <p className="text-xs text-gray-500 mt-1">
                预估金额：¥{milestone.amount.toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex space-x-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 flex items-center justify-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          <Save className="w-4 h-4" />
          <span>保存里程碑</span>
        </button>
      </div>
    </div>
  );
}
