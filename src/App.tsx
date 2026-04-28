import { Layout, Typography } from "antd";

const { Sider, Content } = Layout;

function App() {
  return (
    <Layout className="h-screen">
      <Sider width={260} className="bg-white dark:bg-gray-900 border-r">
        <div className="p-4">
          <Typography.Title level={4} className="!mb-0">
            CodePilot
          </Typography.Title>
        </div>
      </Sider>
      <Layout>
        <Content className="flex items-center justify-center">
          <Typography.Text type="secondary">
            Select or create a session to begin
          </Typography.Text>
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
