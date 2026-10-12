import { Collapse } from "antd";
import { SCRIPT_CONTRACT_SUMMARY } from "@/utils/pageScript";

/** 可折叠的脚本契约说明 */
export const ContractPanel = () => (
  <Collapse
    ghost
    size="small"
    className="script-pkg-contract-collapse"
    defaultActiveKey={[]}
    items={[
      {
        key: "contract",
        label: <span className="script-pkg-block__label">脚本契约</span>,
        children: (
          <div className="script-pkg-contract">
            <ul className="script-pkg-contract__list">
              {SCRIPT_CONTRACT_SUMMARY.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="script-pkg-contract__hint">
              完整说明见文档「渠道脚本规范」；右侧可插入模板。
            </p>
          </div>
        ),
      },
    ]}
  />
);

export default ContractPanel;
