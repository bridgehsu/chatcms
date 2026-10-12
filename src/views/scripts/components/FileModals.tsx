import { Input, Modal } from "antd";

type NewFileProps = {
  open: boolean;
  loading: boolean;
  value: string;
  onChange: (v: string) => void;
  onCancel: () => void;
  onOk: () => void;
};

export const NewFileModal = ({
  open,
  loading,
  value,
  onChange,
  onCancel,
  onOk,
}: NewFileProps) => (
  <Modal
    title="新建文件"
    open={open}
    onCancel={onCancel}
    onOk={onOk}
    confirmLoading={loading}
    okText="创建"
    destroyOnClose
  >
    <Input
      autoFocus
      placeholder="如 helpers.js"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onPressEnter={onOk}
    />
  </Modal>
);

type RenameProps = {
  open: boolean;
  loading: boolean;
  value: string;
  onChange: (v: string) => void;
  onCancel: () => void;
  onOk: () => void;
};

export const RenameFileModal = ({
  open,
  loading,
  value,
  onChange,
  onCancel,
  onOk,
}: RenameProps) => (
  <Modal
    title="重命名文件"
    open={open}
    onCancel={onCancel}
    onOk={onOk}
    confirmLoading={loading}
    okText="重命名"
    destroyOnClose
  >
    <Input
      autoFocus
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onPressEnter={onOk}
      addonAfter=".js"
    />
  </Modal>
);
