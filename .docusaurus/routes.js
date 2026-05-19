import React from 'react';
import ComponentCreator from '@docusaurus/ComponentCreator';

export default [
  {
    path: '/PlazaDeAbastos-Docs/markdown-page',
    component: ComponentCreator('/PlazaDeAbastos-Docs/markdown-page', 'b73'),
    exact: true
  },
  {
    path: '/PlazaDeAbastos-Docs/docs',
    component: ComponentCreator('/PlazaDeAbastos-Docs/docs', '1db'),
    routes: [
      {
        path: '/PlazaDeAbastos-Docs/docs',
        component: ComponentCreator('/PlazaDeAbastos-Docs/docs', '7b7'),
        routes: [
          {
            path: '/PlazaDeAbastos-Docs/docs',
            component: ComponentCreator('/PlazaDeAbastos-Docs/docs', 'b77'),
            routes: [
              {
                path: '/PlazaDeAbastos-Docs/docs/despliegue',
                component: ComponentCreator('/PlazaDeAbastos-Docs/docs/despliegue', 'f2e'),
                exact: true,
                sidebar: "tutorialSidebar"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    path: '/PlazaDeAbastos-Docs/',
    component: ComponentCreator('/PlazaDeAbastos-Docs/', 'c91'),
    exact: true
  },
  {
    path: '*',
    component: ComponentCreator('*'),
  },
];
