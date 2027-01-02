SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Lot] (
    [Lot] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [Factory] smallint NOT NULL,
    [Line] smallint NOT NULL,
    [Management] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PlanID] smallint NOT NULL,
    [RoutingNo] int NOT NULL,
    [LotStatus] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StartTime] datetime NOT NULL,
    [PlanTime] datetime NOT NULL,
    [EndTime] datetime NOT NULL,
    [InputQty] int NOT NULL,
    [DefectQty] int NOT NULL,
    [CurrentQty] int NOT NULL,
    [PrevProcessTime] datetime NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Lot] PRIMARY KEY CLUSTERED ([Lot] ASC)
);
GO
CREATE NONCLUSTERED INDEX [IX_Lot_PlanID] ON [dbo].[Lot] ([PlanID] ASC) WITH (FILLFACTOR = 70);
GO
