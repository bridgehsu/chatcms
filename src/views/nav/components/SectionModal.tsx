import { useEffect, useState } from "react";
import { Modal, Form, Input, InputNumber } from "antd";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (title: string, sortOrder: number) => Promise<void>;
};

export const SectionModal = ({ open, onClose, onSubmit }: Props) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ title: "", sort_order: 999 });
  }, [open, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    setBusy(true);
    try {
      await onSubmit(
        String(values.title ?? ""),
        Number(values.sort_order ?? 999),
      );
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="新增导航分类"
      open={open}
      onCancel={onClose}
      onOk={() => void handleOk()}
      confirmLoading={busy}
      destroyOnClose
      okText="添加"
    >
      <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
        <Form.Item
          name="title"
          label="分类名称"
          rules={[{ required: true, message: "请填写分类名称" }]}
        >
          <Input placeholder="例如：运营工具" autoFocus />
        </Form.Item>
        <Form.Item name="sort_order" label="排序（数字越小越靠前）">
          <InputNumber style={{ width: "100%" }} placeholder="999" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
