SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[RoutingProcess] (
    [RoutingNo] int NOT NULL,
    [Routing] int NOT NULL,
    [Process] int NOT NULL,
    [Work] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PrevNo] int NOT NULL,
    [NextNo] int NOT NULL,
    [ReworkNo] int NOT NULL,
    [PlanLeadTime] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_RoutingProcess] PRIMARY KEY CLUSTERED ([RoutingNo] ASC)
);
GO
CREATE NONCLUSTERED INDEX [IX_RoutingProcess_Routing] ON [dbo].[RoutingProcess] ([Routing] ASC) WITH (FILLFACTOR = 70);
GO
