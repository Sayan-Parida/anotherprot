export const portfolio = {
  name: 'Sayan',
  profession: 'software engineer',
  contacts: {
    github: 'https://github.com/Sayan-Parida',
    linkedin: 'https://www.linkedin.com/in/sayan-parida-07ba68275',
    email: 'sayanparida140306@gmail.com'
  },
  experience: [
    {
      name: 'KPMG', role: 'Academic Trainee', status: 'Upcoming',
      description: 'Joining the Digital Solutions – Strategy & Insights team.'
    },
    {
      name: 'Team Computers', role: 'Data Analyst Intern', location: 'Gurgaon · Remote',
      description: 'Used SQL joins and aggregations to prepare data for reporting, then built Tableau dashboards to show trends and key metrics.'
    }
  ],
  projects: [
    {
      name: 'Pariet', icon: 'trail', color: 'moss',
      description: 'A local-first research activity tracker.',
      detail: 'Retrace the steps of a research session and pick up from where you left off. Pariet focuses on keeping the context of an investigation close at hand, with a local-first approach.'
    },
    {
      name: 'Bypace', icon: 'terminal', color: 'clay',
      description: 'A local-first CLI for handing off coding context.',
      detail: 'Bypace transfers coding context between AI coding agents. It is designed around the handoff so you can resume work with another agent from the command line.'
    },
    {
      name: 'Kintsugi', icon: 'shield', color: 'slate',
      description: 'A Java runtime security project for the JVM.',
      detail: 'Kintsugi focuses on verifying JVM protection coverage. It helps make it clear which protections are covered at runtime.'
    }
  ]
};
