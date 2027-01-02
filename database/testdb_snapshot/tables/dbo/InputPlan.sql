SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[InputPlan] (
    [PlanID] smallint IDENTITY(1, 1) NOT NULL,
    [PlanDate] date NOT NULL,
    [Management] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Status] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PlanQty] int NOT NULL,
    [ResultQty] int NOT NULL,
    [EventTime] datetime NOT NULL CONSTRAINT [DF_InputPlan_EventTime] DEFAULT (getdate()),
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL CONSTRAINT [DF_InputPlan_EventUser] DEFAULT ('SYSTEM'),
    CONSTRAINT [PK_InputPlan] PRIMARY KEY CLUSTERED ([PlanID] ASC)
);
GO
CREATE NONCLUSTERED INDEX [IX_InputPlan_Plandate_Management] ON [dbo].[InputPlan] ([PlanDate] ASC, [Management] ASC) WITH (FILLFACTOR = 70);
GO
